FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

COPY target/gateway-server-*.jar app.jar

EXPOSE 8080

USER 10001:10001

ENTRYPOINT ["java", "-jar", "app.jar"]