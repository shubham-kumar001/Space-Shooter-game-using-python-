from flask import Flask, render_template, jsonify, send_from_directory
import os

app = Flask(__name__, static_folder='static', template_folder='templates')

highscores = [
    {"player": "NOVA", "score": 25000, "level": 5},
    {"player": "CYPHER", "score": 18000, "level": 4},
    {"player": "BLAZE", "score": 15000, "level": 3},
    {"player": "FROST", "score": 12000, "level": 3},
    {"player": "VECTOR", "score": 9000, "level": 2}
]

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/highscores')
def get_highscores():
    return jsonify(highscores)

@app.route('/sounds/<path:filename>')
def serve_sound(filename):
    return send_from_directory('static/sounds', filename)

if __name__ == '__main__':
    os.makedirs('static/css', exist_ok=True)
    os.makedirs('static/js', exist_ok=True)
    os.makedirs('static/sounds', exist_ok=True)
    os.makedirs('static/images', exist_ok=True)
    os.makedirs('templates', exist_ok=True)
    
    print("""
    ███████╗██████╗  █████╗  ██████╗███████╗    ███████╗██╗  ██╗ ██████╗  ██████╗ ████████╗████████╗███████╗██████╗ 
    ██╔════╝██╔══██╗██╔══██╗██╔════╝██╔════╝    ██╔════╝██║  ██║██╔═══██╗██╔═══██╗╚══██╔══╝╚══██╔══╝██╔════╝██╔══██╗
    ███████╗██████╔╝███████║██║     ███████╗    ███████╗███████║██║   ██║██║   ██║   ██║      ██║   █████╗  ██████╔╝
    ╚════██║██╔═══╝ ██╔══██║██║     ╚════██║    ╚════██║██╔══██║██║   ██║██║   ██║   ██║      ██║   ██╔══╝  ██╔══██╗
    ███████║██║     ██║  ██║╚██████╗███████║    ███████║██║  ██║╚██████╔╝╚██████╔╝   ██║      ██║   ███████╗██║  ██║
    ╚══════╝╚═╝     ╚═╝  ╚═╝ ╚═════╝╚══════╝    ╚══════╝╚═╝  ╚═╝ ╚═════╝  ╚═════╝    ╚═╝      ╚═╝   ╚══════╝╚═╝  ╚═╝
    
    ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
    Ready for Launch... 
    TIP: Use power-ups strategically against boss enemies
    ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
    """)
    
    print("🎮 Server running: http://127.0.0.1:5000")
    print("🚀 Open in Chrome/Firefox for best experience")
    
    app.run(debug=True, host='0.0.0.0', port=5000)