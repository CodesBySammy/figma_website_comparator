const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const figmaService = require('../services/figmaService');
const webExtractor = require('../services/webExtractor');
const geminiService = require('../services/geminiService');
const ComparisonRun = require('../models/ComparisonRun');

router.post('/run', async (req, res) => {
  const { figmaUrl, nodeId, webUrl } = req.body;
  if (!figmaUrl || !nodeId || !webUrl) {
    return res.status(400).json({ error: 'figmaUrl, nodeId, and webUrl are required' });
  }

  let runId = 'local-run-' + Date.now();
  let run;
  
  if (mongoose.connection.readyState === 1) {
    run = new ComparisonRun({ figmaUrl, webUrl, status: 'processing' });
    await run.save();
    runId = run._id;
  }

  try {
    console.log('Fetching Figma frame image...');
    const figmaImageUrl = await figmaService.getFrameImageUrl(figmaUrl, nodeId);
    
    console.log('Extracting Web screenshot...');
    const webRaw = await webExtractor.extract(webUrl);

    console.log('Running Gemini comparison...');
    const differences = await geminiService.compareImages(figmaImageUrl, webRaw.screenshot);

    if (run) {
      run.differences = differences;
      run.figmaData = { imageUrl: figmaImageUrl };
      run.status = 'completed';
      await run.save();
    }

    res.json({
      success: true,
      runId,
      figmaImageUrl,
      screenshot: webRaw.screenshot,
      differences
    });

  } catch (error) {
    console.error(error);
    if (run) {
      run.status = 'failed';
      await run.save();
    }
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const run = await ComparisonRun.findById(req.params.id);
    if (!run) return res.status(404).json({ error: 'Not found' });
    res.json(run);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
