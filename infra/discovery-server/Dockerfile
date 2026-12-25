FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

COPY target/discovery-server-*.jar app.jar

EXPOSE 8761

USER 10001:10001

ENTRYPOINT ["java", "-jar", "app.jar"]