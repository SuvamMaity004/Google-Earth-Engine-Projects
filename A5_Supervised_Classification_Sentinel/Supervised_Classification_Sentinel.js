
// ROI
var countries = ee.FeatureCollection('USDOS/LSIB_SIMPLE/2017');
var roi = countries.filter(ee.Filter.eq('country_na', 'Swaziland'));
Map.addLayer(roi, {}, 'Swaziland', false);

// Load Sentinel data
var image = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
  .filterDate('2020-01-01', '2020-01-30')
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
  .filterBounds(roi)
  .median();

var visParamsTrue = {bands: ['B4', 'B3', 'B2'], min: 0, max: 2500, gamma: 1.1};
Map.addLayer(image.clip(roi), visParamsTrue, 'Sentinel 2020');
Map.centerObject(roi, 8);

// Create Training Data
var training = water.merge(barren).merge(cropland).merge(forest).merge(urban);
print(training);

var label = 'Class';
var bands = ['B2', 'B3', 'B4', 'B8'];
var input = image.select(bands);

// Overlay the points on the imagery to get training
var trainImage = input.sampleRegions({
  collection: training,
  properties: [label],
  scale: 30
});

var trainingData = trainImage.randomColumn();
var trainSet = trainingData.filter(ee.Filter.lessThan('random', 0.8));
var testSet = trainingData.filter(ee.Filter.greaterThanOrEquals('random', 0.8));

print(trainSet);
print(testSet);

// Classification Model
var classifier = ee.Classifier.smileCart().train(trainSet, label, bands);

// Classify the image
var classified = input.classify(classifier);
print(classified);

// Define a palette for the classification
var landcoverPalette = [
  '133CE6', //water (0)
  '555553', //barren (1)
  'FAF705', //cropland (2)
  '156924', //forest (3)
  'EF3C3C'  //urban (4)
];

Map.addLayer(classified.clip(roi), {palette: landcoverPalette, min: 0, max: 4}, 'Classification CART');

// Accuracy Assessment
var confusionMatrix = ee.ConfusionMatrix(testSet.classify(classifier)
  .errorMatrix({
    actual: 'Class',
    predicted: 'classification'
  }));

print('Confusion matrix:', confusionMatrix);
print('Overall Accuracy:', confusionMatrix.accuracy());
