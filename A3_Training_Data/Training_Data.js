// Load Landsat 8 Collection 2
var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
.filterDate('2017-01-01', '2018-01-01')
.filterBounds(roi);
print( collection.size());
// Create median composite
var image = collection.median();

// Apply scaling factors
var scaledImage = image.select(['SR_B4', 'SR_B3', 'SR_B2'])
.multiply(0.0000275)
.add(-0.2);

// Visualization
var visParams = {
  bands: ['SR_B4', 'SR_B3', 'SR_B2'],
  min: 0.02,
  max: 0.30,
  gamma: 1.4
};

// Display
Map.addLayer(
  scaledImage,
  visParams,
  'Landsat 2017'
);

Map.centerObject(roi, 8);

// Merge all training datasets

var trainingData = Water
  .merge(Urban)
  .merge(Forest)
  .merge(Cropland)
  .merge(Barren);

Map.addLayer(trainingData, {}, 'Training Data');
print(trainingData);