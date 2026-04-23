const puppeteer = require('puppeteer');

class WebExtractor {
  async extract(url) {
    const browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    
    // Add http protocol if missing
    if (!url.startsWith('http') && !url.startsWith('file://')) {
        url = url.includes(':') || url.startsWith('/') ? `file://${url}` : `http://${url}`;
    }

    await page.goto(url, { waitUntil: 'networkidle0' });

    const elements = await page.evaluate(() => {
      const results = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, null, false);
      let node;
      while ((node = walker.nextNode())) {
        const rect = node.getBoundingClientRect();
        // Skip hidden or empty elements
        if (rect.width === 0 || rect.height === 0) continue;
        
        const style = window.getComputedStyle(node);
        
        let type = 'container';
        if (['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SPAN', 'A', 'LI'].includes(node.tagName)) type = 'text';
        if (node.tagName === 'IMG') type = 'image';
        if (node.tagName === 'BUTTON') type = 'button';

        // Get direct text content only (not children)
        let text = '';
        if (type === 'text' || type === 'button') {
          for (const child of node.childNodes) {
            if (child.nodeType === Node.TEXT_NODE) text += child.textContent.trim() + ' ';
          }
          text = text.trim();
        }

        results.push({
          id: node.id || Math.random().toString(36).substr(2, 9),
          domId: node.id || '',
          className: (node.className && typeof node.className === 'string') ? node.className : '',
          tagName: node.tagName,
          type,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          color: style.color,
          backgroundColor: style.backgroundColor,
          boxShadow: style.boxShadow,
          fontFamily: style.fontFamily,
          fontSize: parseFloat(style.fontSize),
          fontWeight: style.fontWeight,
          role: node.getAttribute('role') || null,
          ariaLabel: node.getAttribute('aria-label') || null,
          text
        });
      }
      return results;
    });

    const screenshot = await page.screenshot({ encoding: 'base64', fullPage: true });
    await browser.close();

    return { elements, screenshot };
  }
}

module.exports = new WebExtractor();
