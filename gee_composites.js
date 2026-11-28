// Ganga at Varanasi: Sentinel-2 seasonal composites (2019-2025)
// Exports 6 bands + MNDWI per season to Google Drive (folder: GeoAI_Ganga)
// Note: MNDWI is cast to int16 on export, so it is recomputed later in Python from B3 and B11.

var aoi = ee.Geometry.Rectangle([82.95, 25.15, 83.12, 25.45]);
Map.centerObject(aoi, 11);
Map.addLayer(aoi, {color: 'red'}, 'AOI', true, 0.4);

function maskS2(img) {
  var scl = img.select('SCL');
  var good = scl.eq(4).or(scl.eq(5)).or(scl.eq(6)).or(scl.eq(7)); // veg, bare, water, unclassified
  return img.updateMask(good)
            .select(['B2','B3','B4','B8','B11','B12'])
            .copyProperties(img, ['system:time_start']);
}

function composite(year, start, end) {
  var col = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(aoi)
    .filterDate(year + start, year + end)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 40))
    .map(maskS2);
  var img = col.median().clip(aoi);
  var mndwi = img.normalizedDifference(['B3','B11']).rename('MNDWI');
  return img.addBands(mndwi);
}

var years = [2019, 2020, 2021, 2022, 2023, 2024, 2025];

years.forEach(function(y) {
  // Pre-monsoon (low flow) and post-monsoon (after floods)
  var seasons = [
    {name: 'pre',  s: '-03-01', e: '-05-31'},
    {name: 'post', s: '-10-15', e: '-12-15'}
  ];
  seasons.forEach(function(se) {
    var img = composite(y, se.s, se.e);
    if (y === 2023) {
      Map.addLayer(img, {bands: ['B4','B3','B2'], min: 200, max: 2500}, y + '_' + se.name, false);
      Map.addLayer(img.select('MNDWI'), {min: -0.5, max: 0.8, palette: ['brown','white','blue']}, y + '_' + se.name + '_MNDWI', false);
    }
    Export.image.toDrive({
      image: img.toInt16(),
      description: 'ganga_' + y + '_' + se.name,
      folder: 'GeoAI_Ganga',
      region: aoi,
      scale: 10,
      crs: 'EPSG:32644',      // UTM 44N
      maxPixels: 1e10
    });
  });
});

// Reference water layer (JRC Global Surface Water) for validation
var jrc = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').clip(aoi);
Map.addLayer(jrc.select('occurrence'), {min: 0, max: 100, palette: ['white','lightblue','blue']}, 'JRC occurrence', false);
Export.image.toDrive({
  image: jrc.select(['occurrence','seasonality']).toByte(),
  description: 'ganga_jrc_water',
  folder: 'GeoAI_Ganga',
  region: aoi,
  scale: 30,
  crs: 'EPSG:32644',
  maxPixels: 1e10
});
