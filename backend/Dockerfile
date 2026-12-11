# Build stage: compile and package the jar (tests run in CI, not here)
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q package -DskipTests

# Run stage: just a JRE and the jar, as a non-root user
FROM eclipse-temurin:17-jre
RUN useradd --system --uid 1001 taskpilot
WORKDIR /app
COPY --from=build /app/target/taskpilot-backend.jar app.jar
USER taskpilot
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
