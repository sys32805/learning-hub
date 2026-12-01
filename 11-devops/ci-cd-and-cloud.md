# CI/CD, Git and cloud essentials

**Home:** [DevOps](11-devops/README.md)

## 1. CI/CD pipeline stages
```text
Commit -> Build -> Unit tests -> Static analysis (Sonar, SpotBugs) -> Dependency scan
       -> Package image -> Push to registry -> Deploy to staging -> Integration/smoke tests
       -> Approval (optional) -> Deploy to prod -> Verify -> Roll back if bad
```
- **CI** (continuous integration): every push builds and tests. Keep the main branch always releasable.
- **Continuous delivery:** every good build can be deployed with a click. **Continuous deployment:** it deploys automatically.
- Fast feedback: pipeline under 10 minutes. Cache Maven dependencies, run tests in parallel.

### GitHub Actions example
```yaml
name: ci
on:
  pull_request:
  push: { branches: [main] }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 21, cache: maven }
      - run: ./mvnw -B verify
      - uses: docker/build-push-action@v6
        if: github.ref == 'refs/heads/main'
        with: { push: true, tags: "ghcr.io/${{ github.repository }}:${{ github.sha }}" }
```
Tag images with the commit SHA or version, never rely on `latest`.

## 2. Deployment strategies
| Strategy | How | Risk / cost |
|----------|-----|-------------|
| Rolling | Replace pods gradually | Two versions run together, needs backward compatibility |
| Blue-green | Full second environment, switch traffic | Instant rollback, double resources |
| Canary | Send 1 to 10% of traffic to the new version, watch metrics, then increase | Needs good metrics and routing |
| Feature flags | Deploy code dark, enable per user/segment | Flag cleanup and testing combos |

**Database changes** must be backward compatible: expand (add nullable column) then deploy code then contract (remove old column later). Run migrations with Flyway or Liquibase as part of the release.

## 3. Git skills seniors need
- Branching: trunk-based with short-lived feature branches and PRs, or Git Flow for versioned releases.
- `merge` keeps history, `rebase` rewrites it for a linear history. Never rebase shared branches.
- `git cherry-pick`, `git revert` (safe undo on shared branches), `git reset` (local only), `git stash`, `git bisect` (find the commit that broke it), `git reflog` (recover lost commits).
- Resolve conflicts, write small commits with clear messages, review PRs for correctness, tests, naming, security.

## 4. AWS essentials
| Need | Service |
|------|---------|
| Virtual servers | EC2 (Auto Scaling Group + Load Balancer) |
| Containers | ECS, EKS (Kubernetes), Fargate (serverless containers) |
| Functions | Lambda |
| Object storage | S3 (pre-signed URLs for uploads) |
| Relational DB | RDS / Aurora (Multi-AZ for failover, read replicas for reads) |
| NoSQL | DynamoDB |
| Cache | ElastiCache (Redis) |
| Queue / pub-sub | SQS (queue), SNS (fan-out), Kinesis / MSK (streams, Kafka) |
| Edge / CDN | CloudFront, Route 53 (DNS) |
| Network | VPC, public/private subnets, security groups, NAT gateway |
| Identity | IAM roles (least privilege), Cognito |
| Config / secrets | Parameter Store, Secrets Manager |
| Observability | CloudWatch logs/metrics/alarms, X-Ray |

Key ideas: put application and database in **private subnets**, expose only the load balancer. Use **IAM roles** instead of access keys in code. Multi-AZ for availability. Cost awareness: right-size, autoscale, use S3 lifecycle rules.

## 5. Interview answers
**Q: Explain your CI/CD.**
Describe your real pipeline: trigger, build, tests, scan, image, deploy, verification and rollback. Mention quality gates and how you keep it fast.

**Q: How do you roll back safely?**
Redeploy the previous image tag (immutable images), keep DB changes backward compatible so old code still works, and use flags to disable features without a deploy.

**Q: How do you deploy a breaking API change?**
Version the API, run old and new together, migrate clients, then retire the old version. Or expand and contract.

**Q: How do you keep secrets out of the repo?**
Environment injection from a secret manager, CI secret store, pre-commit scanning (gitleaks), and rotate any secret that leaked.
