// ROI
var countries = ee.FeatureCollection('USDOS/LSIB_SIMPLE/2017');
var roi = countries.filter(ee.Filter.eq('country_na', 'Swaziland'));
Map.addLayer(roi, {}, 'Swaziland', false);
Map.centerObject (roi, 10);

// Load Sentinel data
var image = ee.ImageCollection("LANDSAT/LC08/C02/T1_L2")
  .filterDate('2020-01-01', '2020-03-31')
  .filter(ee.Filter.lt('CLOUD_COVER', 50))
  .filterBounds(roi)
  .select(['SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B6', 'SR_B7'])
  .median()
  .multiply(0.0000275)
  .add(-0.2);

var visPaaramsTrue = {bands: ['SR_B4', 'SR_B3', 'SR_B2'], min: 0.02, max:0.3, gamma: 1.4};
Map.addLayer(image.clip(roi), visPaaramsTrue, 'Landsat2020');
Map.centerObject(roi, 10);

// Import training data
var training = ee.FeatureCollection('users/midekisa/Training_Cover_Swazi');
print(training);

var label = 'Class';
var bands = ['SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B7'];
var input = image.select(bands);

// Overlay the points on the imagery to get training.
var trainImage = input.sampleRegions({
  collection: training,
  properties: [label],
  scale: 30
}).filter(ee.Filter.notNull(bands.concat([label])));
print(trainImage);

// Split training and testing data
var trainingData = trainImage.randomColumn();
var trainSet = trainingData.filter(ee.Filter.lessThan('random', 0.8));
var testSet = trainingData.filter(ee.Filter.greaterThanOrEquals('random', 0.8));

// Classification Model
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