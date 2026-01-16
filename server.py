
from flask import Flask, request, jsonify
from flask_cors import CORS
import yt_dlp
import os
import base64
import tempfile

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

@app.route('/api/process-youtube', methods=['POST'])
def process_youtube():
    data = request.json
    if not data or 'url' not in data:
        return jsonify({'error': 'No URL provided'}), 400

    youtube_url = data['url']
    
    try:
        # Create a temporary directory for the download
        with tempfile.TemporaryDirectory() as temp_dir:
            ydl_opts = {
                'format': 'bestaudio/best',
                'outtmpl': os.path.join(temp_dir, 'audio.%(ext)s'),
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': '192',
                }],
                'quiet': True,
                'no_warnings': True,
                # Explicitly use nodejs as the JS runtime
                'js_runtimes': {
                    'node': {}
                },
                # Use iOS client to avoid bot detection and JS issues
                'extractor_args': {
                    'youtube': {
                        'player_client': ['android']
                    }
                },
                # Add headers to avoid bot detection
                'http_headers': {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': '*/*',
                    'Accept-Language': 'en-US,en;q=0.5',
                }
            }

            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                ydl.download([youtube_url])

            # Find the downloaded file
            files = os.listdir(temp_dir)
            if not files:
                return jsonify({'error': 'Download failed'}), 500
            
            audio_file = os.path.join(temp_dir, files[0])
            
            # Read file and convert to base64
            with open(audio_file, "rb") as f:
                encoded_string = base64.b64encode(f.read()).decode('utf-8')
            
            return jsonify({
                'audioBase64': encoded_string,
                'mimeType': 'audio/mp3'
            })

    except Exception as e:
        print(f"Error processing YouTube URL: {str(e)}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
