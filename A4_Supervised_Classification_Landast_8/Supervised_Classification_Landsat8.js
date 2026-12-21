 // San Francisco study area

var roi = ee.Geometry.Rectangle([
  -119.48, 36.71,
  -124.39, 38.81
]);

// Load Landsat 8 Collection 2 Level 2

var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
  .filterDate('2025-01-01', '2026-01-01')
  .filterBounds(roi);

// Remove clouds and shadows

var maskClouds = function(image) {
  var qa = image.select('QA_PIXEL');

  var mask = qa.bitwiseAnd(63).eq(0)
    .and(image.select('QA_RADSAT').eq(0));

  return image.updateMask(mask)
    .select([
      'SR_B2', 'SR_B3', 'SR_B4',
      'SR_B5', 'SR_B6', 'SR_B7'
    ])
    .multiply(0.0000275)
    .add(-0.2);
};

// Create median composite

var scaledImage = collection
  .map(maskClouds)
  .median()
  .clip(roi);

// Visualization

var visParamsTrue = {
  bands: ['SR_B4', 'SR_B3', 'SR_B2'],
  min: 0.02,
  max: 0.30,
  gamma: 1.4
};

// Display image

Map.addLayer(
  scaledImage,
  visParamsTrue,
  'San Francisco Landsat 2025'
);

Map.centerObject(roi, 11);

// Create training data

var label = 'Class';

var bands = [
  'SR_B2',
  'SR_B3',
  'SR_B4',
  'SR_B5',
  'SR_B6',
  'SR_B7'
];

var input = scaledImage.select(bands);

var training = Urban
  .merge(Forest)
  .merge(Water)
  .merge(Cropland)
  .merge(Barren);

print(training);

// Overlay the training polygons on the image

var trainImage = input.sampleRegions({
  collection: training,
  properties: [label],
  scale: 30
});

print(trainImage);
print(trainImage.first());

// Split training and testing data

var trainingData = trainImage.randomColumn();

var trainSet = trainingData.filter(
  ee.Filter.lessThan('random', 0.8)
);

var testSet = trainingData.filter(
  ee.Filter.greaterThanOrEquals('random', 0.8)
);

// Classification model

var classifier = ee.Classifier.smileCart()
  .train(trainSet, label, bands);

// Classify the image

var classified = input.classify(classifier);

print(classified.getInfo());

// Define palette

var landcoverPalette = [
  '#F23711',
  '#39854A',
  '#009DFF',
  'FFFF00',
  'A0522D'
];

Map.addLayer(classified, {
  palette: landcoverPalette,
  min: 0,
  max: 4
}, 'San Francisco Land Cover Classification');

// Accuracy assessment

var confusionMatrix = ee.ConfusionMatrix(
  testSet.classify(classifier)
    .errorMatrix({
      actual: label,
      predicted: 'classification'
    })
);

print('Confusion Matrix:', confusionMatrix);
print('Overall Accuracy:', confusionMatrix.accuracy());