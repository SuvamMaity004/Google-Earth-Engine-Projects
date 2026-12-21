 // Load Landsat 8 collection
var collection = ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
  .filterDate('2025-01-01', '2026-01-01')
  .filterBounds(roi);

// Cloud masking function
function maskClouds(image) {
  var qa = image.select('QA_PIXEL');

  var cloudMask = qa.bitwiseAnd(1 << 0).eq(0)
    .and(qa.bitwiseAnd(1 << 1).eq(0))
    .and(qa.bitwiseAnd(1 << 2).eq(0))
    .and(qa.bitwiseAnd(1 << 3).eq(0))
    .and(qa.bitwiseAnd(1 << 4).eq(0))
    .and(qa.bitwiseAnd(1 << 5).eq(0));

  // Apply scaling
  var optical = image.select(['SR_B4', 'SR_B3', 'SR_B2'])
    .multiply(0.0000275)
    .add(-0.2);

  return optical.updateMask(cloudMask);
}

// Apply cloud masking
var cleanCollection = collection.map(maskClouds);

// Create median composite
var composite = cleanCollection.median().clip(roi);

// Visualization
var visParams = {
  bands: ['SR_B4', 'SR_B3', 'SR_B2'],
  min: 0.02,
  max: 0.30,
  gamma: 1.3
};

// Display
Map.addLayer(composite, visParams, 'Kolkata Landsat 2025');

Map.centerObject(roi, 10);
