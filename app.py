import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Constants
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 3600  # Cache feed for 1 hour

# In-memory cache
feed_cache = {
    "data": None,
    "last_fetched": 0
}

def clean_html_to_text(html_content):
    """Simple helper to strip HTML tags and normalize whitespace."""
    # Strip HTML tags
    text = re.sub(r'<[^>]+>', ' ', html_content)
    # Replace multiple spaces/newlines with a single space
    text = ' '.join(text.split())
    return text.strip()

def extract_links(html_content):
    """Extract links from the HTML content."""
    # Find all href="url" or href='url'
    links = re.findall(r'href=["\'](https?://[^"\']+)["\']', html_content)
    return list(dict.fromkeys(links))  # Remove duplicates preserving order

def fetch_and_parse_feed(force=False):
    """Fetch the feed from Google and parse it into individual updates."""
    now = time.time()
    
    # Return cache if valid and not forced
    if not force and feed_cache["data"] is not None and (now - feed_cache["last_fetched"]) < CACHE_DURATION:
        return feed_cache["data"], "cached"
        
    try:
        headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityFeedReader/1.0'}
        req = urllib.request.Request(FEED_URL, headers=headers)
        
        # 10 second timeout
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        entries = root.findall('atom:entry', ns)
        
        parsed_updates = []
        
        for entry in entries:
            date_str = entry.find('atom:title', ns).text
            updated_str = entry.find('atom:updated', ns).text
            content_elem = entry.find('atom:content', ns)
            content_html = content_elem.text if content_elem is not None else ""
            
            # Split the entry's content by <h3> tags
            parts = re.split(r'(?i)(<h3>.*?</h3>)', content_html)
            
            current_type = "Update"
            for part in parts:
                part = part.strip()
                if not part:
                    continue
                
                # Check if this part is an H3 tag
                h3_match = re.match(r'(?i)<h3>(.*?)</h3>', part)
                if h3_match:
                    current_type = h3_match.group(1).strip()
                else:
                    # Content for current type
                    plain_text = clean_html_to_text(part)
                    links = extract_links(part)
                    
                    # Ensure links are absolute. In Google Cloud feeds they usually are,
                    # but if there's any relative link, fix it.
                    absolute_links = []
                    for link in links:
                        if link.startswith('/'):
                            absolute_links.append("https://cloud.google.com" + link)
                        else:
                            absolute_links.append(link)
                    
                    # Generate a unique ID for selection/referencing
                    # Combination of date, type and brief hash of plain text
                    import hashlib
                    content_hash = hashlib.md5(plain_text.encode('utf-8')).hexdigest()[:8]
                    update_id = f"bq-{updated_str[:10]}-{current_type.lower()}-{content_hash}"
                    
                    parsed_updates.append({
                        'id': update_id,
                        'date': date_str,
                        'updated': updated_str,
                        'type': current_type,
                        'html': part,
                        'text': plain_text,
                        'links': absolute_links
                    })
                    
        # Update cache
        feed_cache["data"] = parsed_updates
        feed_cache["last_fetched"] = now
        return parsed_updates, "fetched"
        
    except Exception as e:
        print(f"Error fetching or parsing feed: {e}")
        # If fetch fails but we have cached data, fall back to it
        if feed_cache["data"] is not None:
            return feed_cache["data"], "fallback_cache"
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('force_refresh', 'false').lower() == 'true'
    try:
        updates, status = fetch_and_parse_feed(force=force_refresh)
        return jsonify({
            'success': True,
            'status': status,
            'count': len(updates),
            'updates': updates
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Default port for development
    app.run(debug=True, port=5000)
