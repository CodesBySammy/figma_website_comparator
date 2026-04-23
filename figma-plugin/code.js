// This code runs in Figma's sandboxed environment.
// It does not have access to the DOM or the network.

// Show the UI (the HTML file) where we CAN make network requests.
figma.showUI(__html__, { width: 300, height: 250 });

// Function to recursively extract node data
function serializeNode(node) {
  // Extract the basic properties you need for DOM comparison
  const data = {
    id: node.id,
    name: node.name,
    type: node.type,
    // Bounding box gives you absolute positioning!
    absoluteBoundingBox: node.absoluteBoundingBox, 
    width: node.width,
    height: node.height,
    characters: node.characters || null, // Text content if it's a text node
    fills: node.fills,
    strokes: node.strokes,
    effects: node.effects || [], // For shadows
    fontName: node.fontName !== figma.mixed ? node.fontName : null,
    fontSize: node.fontSize !== figma.mixed ? node.fontSize : null,
    fontWeight: node.fontWeight !== figma.mixed ? node.fontWeight : null,
    layoutMode: node.layoutMode || null, // Auto-layout
    paddingLeft: node.paddingLeft || null,
    itemSpacing: node.itemSpacing || null,
    cornerRadius: node.cornerRadius !== figma.mixed ? node.cornerRadius : null
  };
  
  // Recursively get children if they exist
  if ('children' in node) {
    data.children = node.children.map(child => serializeNode(child));
  }
  return data;
}

// Listen for messages coming from the UI (ui.html)
figma.ui.onmessage = msg => {
  if (msg.type === 'extract') {
    // If user has something selected, export that. Otherwise export the whole page.
    const selection = figma.currentPage.selection;
    const targetNode = selection.length > 0 ? selection[0] : figma.currentPage;
    
    try {
      const extractedData = serializeNode(targetNode);
      // Send the serialized JSON back to the UI to be POSTed
      figma.ui.postMessage({ type: 'export-data', data: extractedData });
    } catch (e) {
      figma.ui.postMessage({ type: 'error', message: e.message });
    }
  } 
  
  if (msg.type === 'close') {
    figma.closePlugin();
  }
};
