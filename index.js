require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();
const bodyParser = require('body-parser');
const dns = require('dns');

// In-memory "database" to store URL mappings
const urlDatabase = [];
let shortUrlCounter = 1;

// Basic Configuration
const port = process.env.PORT || 3000;

app.use(cors());

// Use body-parser middleware to parse POST request bodies
app.use(bodyParser.urlencoded({ extended: false }));

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

// Your first API endpoint
app.get('/api/hello', function(req, res) {
  res.json({ greeting: 'hello API' });
});

// API endpoint to create a new short URL
app.post('/api/shorturl', function(req, res) {
  const originalUrl = req.body.url;
  let hostname;

  try {
    const urlObject = new URL(originalUrl);
    hostname = urlObject.hostname;
  } catch (err) {
    return res.json({ error: 'invalid url' });
  }

  // Use dns.lookup to verify the hostname exists
  dns.lookup(hostname, (err) => {
    if (err) {
      // If there's an error, it's an invalid URL
      return res.json({ error: 'invalid url' });
    }

    // Check if the URL already exists in our database
    const existingUrl = urlDatabase.find(item => item.original_url === originalUrl);
    if (existingUrl) {
      // If it exists, return the existing mapping
      return res.json({
        original_url: existingUrl.original_url,
        short_url: existingUrl.short_url
      });
    }

    // If the URL is new and valid, create a new short URL
    const newEntry = {
      original_url: originalUrl,
      short_url: shortUrlCounter
    };

    urlDatabase.push(newEntry);
    shortUrlCounter++;

    res.json(newEntry);
  });
});

// API endpoint to redirect to the original URL
app.get('/api/shorturl/:short_url', function(req, res) {
  const shortUrl = parseInt(req.params.short_url, 10);

  // Find the original URL in the database
  const foundUrl = urlDatabase.find(item => item.short_url === shortUrl);

  if (foundUrl) {
    res.redirect(foundUrl.original_url);
  } else {
    res.json({ error: 'No short URL found for the given input' });
  }
});

app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});
