# Kubernetes basics for developers

**Home:** [DevOps](11-devops/README.md)

## 1. Objects
| Object | Purpose |
|--------|---------|
| Pod | Smallest unit. One or more containers sharing network and storage. Disposable. |
| ReplicaSet | Keeps N pod copies running |
| Deployment | Manages ReplicaSets, rolling updates and rollback. Use for stateless apps. |
| StatefulSet | Stable identity and storage (databases, Kafka) |
| Service | Stable virtual IP and DNS name in front of pods. Types: ClusterIP, NodePort, LoadBalancer |
| Ingress | HTTP routing from outside to Services (host, path, TLS) |
| ConfigMap / Secret | Configuration / sensitive configuration (base64, not encryption by default) |
| HPA | Scales replicas on CPU, memory or custom metrics |
| Job / CronJob | Run to completion / scheduled |
| Namespace | Logical separation |

## 2. A Deployment for a Spring Boot app
```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: shop-api }
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  selector: { matchLabels: { app: shop-api } }
  template:
    metadata: { labels: { app: shop-api } }
    spec:
      terminationGracePeriodSeconds: 45
      containers:
        - name: api
          image: registry.example.com/shop-api:1.0.3
          ports: [{ containerPort: 8080 }]
          envFrom:
            - configMapRef: { name: shop-config }
            - secretRef: { name: shop-secrets }
          resources:
            requests: { cpu: "250m", memory: "512Mi" }
            limits:   { memory: "768Mi" }
          startupProbe:
            httpGet: { path: /actuator/health/liveness, port: 8080 }
            failureThreshold: 30
            periodSeconds: 5
          livenessProbe:
            httpGet: { path: /actuator/health/liveness, port: 8080 }
            periodSeconds: 10
          readinessProbe:
            httpGet: { path: /actuator/health/readiness, port: 8080 }
            periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata: { name: shop-api }
spec:
  selector: { app: shop-api }
  ports: [{ port: 80, targetPort: 8080 }]
```

## 3. Key ideas
- **Requests** are what the scheduler reserves. **Limits** are the cap. Exceeding the memory limit gives OOMKilled. Exceeding the CPU limit means throttling (slow, not killed).
- **Liveness**: "restart me if this fails" (a deadlocked app). **Readiness**: "don't send traffic yet" (still warming up, or dependency down). **Startup**: gives slow-starting apps time before liveness begins. Don't put DB checks in liveness, or a DB outage restarts every pod.
- **Rolling update with `maxUnavailable: 0`** and a readiness probe gives zero-downtime deploys. Handle SIGTERM gracefully (`server.shutdown=graceful`) and set `terminationGracePeriodSeconds`.
- **Rollback:** `kubectl rollout undo deployment/shop-api`.
- **HPA:** `kubectl autoscale deployment shop-api --cpu-percent=70 --min=3 --max=10`. Needs resource requests.
- **PodDisruptionBudget** keeps a minimum number of pods during node maintenance.
- Pods are cattle: they get rescheduled and IPs change. Always go through a Service.
- Secrets: use external secret managers or sealed/encrypted secrets. Base64 is not security.

## 4. kubectl you should know
```bash
kubectl get pods -n shop -o wide
kubectl describe pod <pod>                    # events: scheduling, probe failures, OOMKilled
kubectl logs <pod> [-c container] [--previous] -f   # --previous = logs of the crashed container
kubectl exec -it <pod> -- sh
kubectl port-forward svc/shop-api 8080:80
kubectl rollout status|history|undo deployment/shop-api
kubectl top pod
kubectl apply -f deploy.yaml
kubectl get events --sort-by=.metadata.creationTimestamp
```

## 5. Debugging common states
| Status | Likely cause | Check |
|--------|--------------|-------|
| `Pending` | No node with enough CPU/memory, unbound volume | `describe pod` events |
| `ImagePullBackOff` | Wrong image name or no registry credentials | `describe pod` |
| `CrashLoopBackOff` | App exits on start: bad config, missing env, failed migration | `logs --previous` |
| `OOMKilled` (137) | Memory limit too low or leak | `describe pod`, heap and native memory |
| Running but not Ready | Readiness probe failing | probe path, dependency, port |
| Service has no endpoints | Selector labels don't match pod labels | `kubectl get endpoints` |

## 6. Interview answers
**Q: How do you do zero-downtime deployment?**
Rolling update with readiness probes, `maxUnavailable: 0`, graceful shutdown, backward-compatible DB changes, and a quick rollback path. Blue-green or canary for risky changes.

**Q: Liveness vs readiness?**
Liveness restarts a stuck container. Readiness removes the pod from load balancing until it can serve.

**Q: How do pods find each other?**
Through a Service DNS name such as `inventory.shop.svc.cluster.local`. The Service load balances over ready pods.

**Q: Your pod is in CrashLoopBackOff.**
`kubectl logs --previous`, `describe pod` for exit code and events, check env/config/secret mounts and startup dependencies.
