# BigQuery Release Insights 🚀

A sleek, responsive, and interactive single-page web application designed to track and share Google Cloud BigQuery release updates. Built using **Python Flask** on the backend and **Vanilla HTML, CSS, and JavaScript** on the frontend. 

It parses the official Google Cloud BigQuery RSS/Atom feed, splits daily release batches into granular individual updates, and provides a built-in composer to easily share updates on **X (Twitter)** with pre-configured templates, hashtags, and automatic character limit checks.

---

## ✨ Features

- **Granular Updates**: Splits daily release aggregates by type (e.g., *Feature*, *Changed*, *Deprecated*, *Issue*, *Fixed*) so you can select and Tweet about a specific update.
- **X (Twitter) Intent Composer**: Select any release note to load it into the side composer. Customize text, toggle extracted reference links, add quick hashtags, and preview character limits before opening the X publisher.
- **Smart Character Limits**: Tracks character length dynamically according to X's rules (treating any link as exactly 23 characters using the `t.co` standard) and warns you if your text exceeds 280 characters.
- **Optimized Caching**: Features a 1-hour in-memory cache to prevent spamming Google's Atom feed, with a manually triggered **Refresh** option that forces a live fetch and displays a custom spinner.
- **Premium UI Design**: Built with a gorgeous dark mode palette, glassmorphism (`backdrop-filter`), smooth hover scale transformations, custom scrollbars, and pulsing loading shimmers.
- **Fully Responsive**: Optimized for desktop (side-by-side workspace) and mobile (collapsible vertical layout).

---

## 📂 Project Structure

```text
bq-release-notes/
│
├── app.py                 # Flask server with feed fetcher, XML parser, and API endpoint
├── requirements.txt       # Python dependencies (Flask, requests)
├── .gitignore             # Standard project git ignore paths
├── README.md              # Project documentation (this file)
│
├── templates/
│   └── index.html         # Main single-page HTML template
│
└── static/
    ├── css/
    │   └── styles.css     # Premium dark theme and layout styling
    └── js/
        └── app.js         # AJAX, feed filtering, selection, and composer logic
```

---

## 🚀 Getting Started

### Prerequisites
Make sure you have Python (version 3.8 or higher) and Git installed on your system.

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Sharanya-it/Sharanya-S-event-talks-app.git
   cd Sharanya-S-event-talks-app
   ```

2. **Set up a virtual environment**:
   ```bash
   python -m venv .venv
   ```

3. **Activate the environment**:
   - **Windows (PowerShell)**:
     ```powershell
     .venv\Scripts\Activate.ps1
     ```
   - **Windows (CMD)**:
     ```cmd
     .venv\Scripts\activate.bat
     ```
   - **macOS / Linux**:
     ```bash
     source .venv/bin/activate
     ```

4. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

### Running the App

1. Start the Flask development server:
   ```bash
   python app.py
   ```

2. Open your web browser and navigate to:
   👉 **http://127.0.0.1:5000**

---

## 🛠️ Built With

- **Backend**: [Python](https://www.python.org/) & [Flask](https://flask.palletsprojects.com/)
- **Frontend**: Vanilla [HTML5](https://developer.mozilla.org/en-US/docs/Web/HTML), [CSS3](https://developer.mozilla.org/en-US/docs/Web/CSS), and [JavaScript (ES6)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
- **Typography**: [Outfit](https://fonts.google.com/specimen/Outfit) (Headings) & [Inter](https://fonts.google.com/specimen/Inter) (Body) from Google Fonts
- **Data Source**: [Google Cloud Feeds](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml)
