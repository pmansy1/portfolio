# Chat API image for Render (spec component 4). Build from the repo root:
#   docker build -f api/Dockerfile -t portfolio-api .
# The API key is never in the image: Render injects OPENROUTER_API_KEY at run time.

FROM eclipse-temurin:21-jdk AS build
WORKDIR /src/api
COPY api/.mvn .mvn
COPY api/mvnw api/pom.xml ./
RUN ./mvnw -q -B dependency:go-offline
COPY api/src src
RUN ./mvnw -q -B -DskipTests package && cp target/portfolio-api-*.jar /src/app.jar

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 app
COPY --from=build /src/app.jar app.jar
COPY profile/profile.json profile/profile.json
COPY prompts/system.md prompts/system.md
ENV PROFILE_PATH=/app/profile/profile.json \
    PROMPT_PATH=/app/prompts/system.md \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
USER app
EXPOSE 8080
# Render sets PORT; application.properties reads it (default 8080).
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
