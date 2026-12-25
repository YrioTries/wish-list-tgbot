FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

COPY target/config-server-*.jar app.jar

USER 10001:10001

ENTRYPOINT ["java", "-jar", "app.jar"]