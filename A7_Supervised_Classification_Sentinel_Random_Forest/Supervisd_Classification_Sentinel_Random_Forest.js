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

// Import training data
var training = ee.FeatureCollection('users/midekisa/Training_Cover_Swazi');
print(training);

// This property stores the land cover labels as consecutive
// integers starting from zero.
var label = 'Class';
var bands = ['B2', 'B3', 'B4', 'B8'];
var input = image.select(bands);

// Overlay the points on the imagery to get training.
var trainImage = input.sampleRegions({
  collection: training,
  properties: [label],
  scale: 10
});

var trainingData = trainImage.randomColumn();
var trainSet = trainingData.filter(ee.Filter.lessThan('random', 0.8));
var testSet = trainingData.filter(ee.Filter.greaterThanOrEquals('random', 0.8));

// Make a Random Forest classifier and train it.
var classifier = ee.Classifier.smileRandomForest(10)
  .train({
    features: trainSet,
    classProperty: label,
    inputProperties: bands
  });

// Classify the image
 var classified = input.classify(classifier);
 print(classified.getInfo());
 
// Define a palette for the classification.
 var landcoverPalette = [
   '#0c2c84', //water (0)
   '#e31a1c', //urban (1)
   '#005a32', //forest (2)
   'FFB000',  //crop (3)
   '969696',  //barren (4)
];
Map.addLayer(classified.clip(roi), {
  palette: landcoverPalette,
  min: 0,
  max: 4
}, 'classification');