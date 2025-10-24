# Todo Web App

## Running with Docker

To build and run the application with Docker, use the following commands:

**Build the Docker image:**
```
docker build -t todo-web .
```

**Run the Docker container:**
```
docker run -p 8080:80 -v "C:\Users\w501232\Work\todo-web:/usr/share/nginx/html" todo-web
```

This will start a web server on `http://localhost:8080`. Any changes you make to the files in `C:\Users\w501232\Work\todo-web` will be reflected in the browser after a refresh.

## Running with Python

To run the application with the Python web server, use the following command:

```
python server.py
```

This will start a web server on `http://localhost:8000`.