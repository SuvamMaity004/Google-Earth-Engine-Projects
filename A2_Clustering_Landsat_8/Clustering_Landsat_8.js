// Unsupervised Classification using Landsat 8

// Step 1: Create region
var region = ee.Geometry.Rectangle(
  [31.56, -26.24, 31.78, -26.09]
);

Map.addLayer(region, {}, 'Region');
Map.centerObject(region, 10);

// Step 2: Load Landsat 8 Collection 2
var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
  .filterDate('2017-01-01', '2018-01-01')
  .filterBounds(region)
  .filter(ee.Filter.lt('CLOUD_COVER', 30));

// Step 3: Cloud masking and scaling
function maskClouds(image) {
  var qa = image.select('QA_PIXEL');

  var mask = qa.bitwiseAnd(1 << 0).eq(0)
    .and(qa.bitwiseAnd(1 << 1).eq(0))
    .and(qa.bitwiseAnd(1 << 2).eq(0))
    .and(qa.bitwiseAnd(1 << 3).eq(0))
    .and(qa.bitwiseAnd(1 << 4).eq(0))
    .and(qa.bitwiseAnd(1 << 5).eq(0));

  var optical = image.select([
    'SR_B2', 'SR_B3', 'SR_B4',
    'SR_B5', 'SR_B6', 'SR_B7'
  ]).multiply(0.0000275).add(-0.2);

  return optical.updateMask(mask);
}

// Step 4: Create median composite
var image = collection.map(maskClouds)
  .median()
  .clip(region);

// Step 5: Display satellite image
var visParams = {
  bands: ['SR_B4', 'SR_B3', 'SR_B2'],
  min: 0,
  max: 0.3,
  gamma: 1.4
};

Map.addLayer(image, visParams, 'Landsat 2017');

// Step 6: Create training dataset
var training = image.sample({
  region: region,
  scale: 30,
  numPixels: 5000,
  tileScale: 4
});

// Step 7: Train K-Means clusterer
var clusterer = ee.Clusterer.wekaKMeans(15)
  .train(training);

// Step 8: Apply clustering
var result = image.cluster(clusterer);

// Step 9: Display classification
Map.addLayer(
  result.randomVisualizer(),
  {},
  'Unsupervised Classification'
);
