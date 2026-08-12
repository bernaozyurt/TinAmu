from dotenv import load_dotenv
from flask_cors import CORS
from flask import Flask

load_dotenv()

from app import create_app, socketio

#app = Flask(__name__)
#CORS(app)
app = create_app()

if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5000, debug=True, allow_unsafe_werkzeug=True)
