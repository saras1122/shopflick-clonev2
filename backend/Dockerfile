# syntax=docker/dockerfile:1
# Build: Maven wrapper inside a JDK image; dependencies are cached in their own layer.
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /src
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q -DskipTests package && cp target/shopflick-api-*.jar /app.jar

# Run: JRE only, non-root user, data on the /data volume.
FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S shopflick && adduser -S shopflick -G shopflick \
    && mkdir -p /data/db /data/images && chown -R shopflick:shopflick /data
WORKDIR /app
COPY --from=build --chown=shopflick:shopflick /app.jar app.jar
USER shopflick
ENV SPRING_PROFILES_ACTIVE=prod \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s --retries=6 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"' || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
