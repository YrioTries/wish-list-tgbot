ARG JAVA_IMAGE
FROM ${JAVA_IMAGE}

WORKDIR /app
COPY target/config-server-*.jar app.jar

USER 10001:10001
ENTRYPOINT ["java", "-jar", "app.jar"]
