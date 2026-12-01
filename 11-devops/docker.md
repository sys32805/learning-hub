# Docker for Java services

**Home:** [DevOps](11-devops/README.md)

## 1. Dockerfile (multi-stage, layered)
```dockerfile
# ---- build stage ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY pom.xml mvnw ./
COPY .mvn .mvn
RUN ./mvnw -q dependency:go-offline        # cached while pom.xml is unchanged
COPY src src
RUN ./mvnw -q package -DskipTests

# ---- run stage ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 appuser
COPY --from=build /app/target/*.jar app.jar
USER appuser                                 # do not run as root
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
ENTRYPOINT ["java", "-jar", "app.jar"]
```
Why:
- **Multi-stage** keeps the JDK, Maven and sources out of the final image (smaller, fewer vulnerabilities).
- **Layer order** puts rarely changing steps first so the build cache works. Dependencies change less than code.
- **Non-root user** limits damage if the app is compromised.
- Use a **`.dockerignore`** (`target/`, `.git`, `.idea`).
- Spring Boot layered jars (`java -Djarmode=tools extract --layers`) or buildpacks (`./mvnw spring-boot:build-image`) give better layering without a Dockerfile.
- Pin base image versions. Scan images (Trivy, Grype).

## 2. JVM inside containers
- Modern JVMs read cgroup limits. Set the heap as a percentage: `-XX:MaxRAMPercentage=75`. Leave room for Metaspace, thread stacks, direct buffers.
- Container memory limit hit means the kernel kills the process: **OOMKilled (exit 137)**. This is different from a Java `OutOfMemoryError`.
- CPU limit affects the number of GC and compiler threads and `Runtime.availableProcessors()`. Check pool sizes that depend on it.
- Handle `SIGTERM`: `server.shutdown=graceful` so in-flight requests finish. Use the exec form of `ENTRYPOINT` (JSON array) so Java is PID 1 and receives signals.

## 3. Commands
```bash
docker build -t shop-api:1.0 .
docker run -d --name api -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod shop-api:1.0
docker logs -f api
docker exec -it api sh
docker ps / docker stop / docker rm
docker image prune
```

## 4. Compose for local development
```yaml
services:
  db:
    image: postgres:16
    environment: { POSTGRES_PASSWORD: secret, POSTGRES_DB: shop }
    ports: ["5432:5432"]
    volumes: [dbdata:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
  redis:
    image: redis:7
  api:
    build: .
    ports: ["8080:8080"]
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/shop
      SPRING_DATASOURCE_PASSWORD: secret
    depends_on:
      db: { condition: service_healthy }
volumes:
  dbdata:
```
Service names (`db`) work as hostnames on the Compose network.

## 5. Interview answers
**Q: Why is my container killed with 137?**
It exceeded its memory limit (OOMKilled). Reduce heap percentage, find native memory use (thread count, direct buffers, Metaspace), or raise the limit.

**Q: How do you keep images small and safe?**
Multi-stage build, slim JRE base, non-root user, no build tools in the final image, pinned versions, vulnerability scans.

**Q: Where do secrets go?**
Not in the image or the repo. Inject at runtime via environment, orchestrator secrets, or a vault.

**Q: Containers are ephemeral. How do you keep data?**
Volumes (or managed services). Keep the application stateless and store state in a DB, cache or object storage.
