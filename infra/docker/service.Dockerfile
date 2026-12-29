# Imagen de cualquier microservicio del monorepo. Uso: --build-arg MODULE=services/company-service
# El contexto de build es la raíz del repo (lo indica docker-compose).
FROM docker.io/library/maven:3.9-eclipse-temurin-21 AS build
ARG MODULE
WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/root/.m2 mvn -q -B -pl ${MODULE} -am package -DskipTests \
    && cp ${MODULE}/target/*.jar /app.jar

FROM docker.io/library/eclipse-temurin:21-jre
COPY --from=build /app.jar /app.jar
# Sin root: si alguien explota el servicio, no manda en el contenedor.
USER 10001
ENTRYPOINT ["java", "-jar", "/app.jar"]
