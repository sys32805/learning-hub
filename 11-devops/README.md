# DevOps basics for Java developers

**Level:** SDE-2 / SDE-3
**Related:** [Microservices architecture](08-system-design/microservices-architecture.md) | [Spring microservices](05-spring-boot/interview/microservices-spring-cloud.md)

You are not interviewed as a DevOps engineer, but a senior Java developer must be able to containerise, deploy, and debug a service.

| Page | Contents |
|------|----------|
| [Docker](11-devops/docker.md) | Dockerfile, layers, JVM in containers, Compose |
| [Kubernetes](11-devops/kubernetes.md) | Pods, Deployments, Services, probes, config, HPA, debugging |
| [CI/CD and cloud](11-devops/ci-cd-and-cloud.md) | Pipelines, deployment strategies, AWS essentials, Git |

## Quick Q&A
- **Image vs container?** Image is the read-only template. Container is a running instance.
- **VM vs container?** VM virtualises hardware with its own OS. Container shares the host kernel, isolated with namespaces and cgroups.
- **Build once, deploy many?** The same image goes to test, staging and prod. Only config changes.
- **What is 12-factor?** Config in environment, stateless processes, logs to stdout, disposable processes, dev/prod parity, backing services as attached resources.
