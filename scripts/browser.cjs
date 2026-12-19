const { chromium } = require('playwright');

module.exports = () => chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--mute-audio']
});
