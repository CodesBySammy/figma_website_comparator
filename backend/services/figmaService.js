const axios = require('axios');

class FigmaService {
  constructor() {
    this.token = process.env.FIGMA_TOKEN;
    this.client = axios.create({
      baseURL: 'https://api.figma.com/v1',
      headers: { 'X-Figma-Token': this.token }
    });
  }

  extractFileId(url) {
    const match = url.match(/(?:file|design)\/([^\/?]+)/);
    return match ? match[1] : url;
  }

  async getFrameImageUrl(figmaUrl, nodeId) {
    const fileId = this.extractFileId(figmaUrl);
    if (!nodeId) throw new Error('Figma Node ID is required for visual comparison.');
    
    try {
      const response = await this.client.get(`/images/${fileId}?ids=${nodeId}&format=png`);
      const images = response.data.images;
      
      if (!images || !images[nodeId]) {
          throw new Error('Could not render image for the given Node ID.');
      }
      
      return images[nodeId];
    } catch (error) {
      console.error('Error fetching Figma Image:', error?.response?.data || error.message);
      throw new Error('Failed to fetch Figma Image. Check URL, Node ID, and token.');
    }
  }
}

module.exports = new FigmaService();
