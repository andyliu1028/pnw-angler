export const wdfwMarkerSource = 'https://geodataservices.wdfw.wa.gov/arcgis/rest/services/FP_Projects/Recreational_Marine_Area/MapServer/0'
export const marineAreaDefinitions = 'https://app.leg.wa.gov/wac/default.aspx?cite=220-311-010'

// WDFW marker SiteIDs and WGS 84 coordinates retrieved December 17, 2026.
// Vashon Point uses WDFW Major_Fishing_Area/MapServer/3, OBJECTID 201.
const markers = {
  10170: { name: "Buoy 10", latitude: 46.253745, longitude: -124.055010 },
  101386: { name: "Leadbetter Point", latitude: 46.639214, longitude: -124.057106 },
  104577: { name: "Queets River", latitude: 47.537744, longitude: -124.353750 },
  200002: { name: "46°39'12\"N, 124°3'31\"W", latitude: 46.653328, longitude: -124.058596 },
  10222: { name: "46°39'12\"N, 124°5'20\"W", latitude: 46.653333, longitude: -124.088889 },
  200062: { name: "46°44'40\"N, 124°5'20\"W", latitude: 46.744439, longitude: -124.088874 },
  101372: { name: "North Jetty", latitude: 46.926951, longitude: -124.177193 },
  10139: { name: "South Jetty", latitude: 46.906193, longitude: -124.158177 },
  100130: { name: "Cape Alava", latitude: 48.164894, longitude: -124.728060 },
  102845: { name: "Sekiu River", latitude: 48.287840, longitude: -124.395303 },
  104574: { name: "Low Point", latitude: 48.159949, longitude: -123.826860 },
  104573: { name: "Lyre River", latitude: 48.159088, longitude: -123.828107 },
  101695: { name: "Partridge Point", latitude: 48.224496, longitude: -122.769880 },
  101697: { name: "Point Wilson", latitude: 48.143685, longitude: -122.754991 },
  10051: { name: "Trial Island Light", latitude: 48.395083, longitude: -123.305167 },
  10057: { name: "Rosario Strait Lighted Buoy R", latitude: 48.273134, longitude: -123.110206 },
  10225: { name: "Smith Island Light", latitude: 48.320640, longitude: -122.830963 },
  10050: { name: "Lawson Reef Light", latitude: 48.400925, longitude: -122.715706 },
  10046: { name: "Initiative 77 marker", latitude: 48.420606, longitude: -122.667899 },
  101746: { name: "West Point", latitude: 48.401763, longitude: -122.664062 },
  101753: { name: "Reservation Head", latitude: 48.412349, longitude: -122.657419 },
  105713: { name: "Swinomish Slough railroad bridge", latitude: 48.458375, longitude: -122.515346 },
  105712: { name: "Highway 532 Bridge", latitude: 48.239738, longitude: -122.389041 },
  10075: { name: "Saratoga Pass Light 4", latitude: 48.132600, longitude: -122.510870 },
  101616: { name: "Possession Point", latitude: 47.906042, longitude: -122.384627 },
  10092: { name: "Mukilteo shipwreck", latitude: 47.893050, longitude: -122.328514 },
  103200: { name: "Hood Canal Bridge", latitude: 47.859317, longitude: -122.623697 },
  101605: { name: "Apple Cove Point", latitude: 47.814564, longitude: -122.483412 },
  101607: { name: "Edwards Point", latitude: 47.802691, longitude: -122.394304 },
  vashon: {
    name: "Vashon Point",
    latitude: 47.511042,
    longitude: -122.473773,
    source: 'https://geodataservices.wdfw.wa.gov/arcgis/rest/services/ApplicationServices/Major_Fishing_Area/MapServer/3',
  },
  102285: { name: "Tacoma Narrows Bridge", latitude: 47.268738, longitude: -122.551098 },
}

// Associate named landmarks with the areas whose definitions reference them.
const markerIdsByArea = {
  '1': [10170, 101386],
  '2': [101386, 104577],
  '2-1': [200002, 10222, 200062],
  '2-2': [101372, 10139],
  '3': [104577, 100130],
  '4': [100130, 102845],
  '5': [102845, 104574, 104573],
  '6': [104574, 101695, 101697, 10051, 10057, 10225, 10050, 10046],
  '7': [10051, 10057, 10225, 10050, 10046],
  '8-1': [101746, 101753, 105713, 105712, 10075],
  '8-2': [10075, 101616, 10092],
  '9': [101695, 101697, 101616, 10092, 103200, 101605, 101607],
  '10': [101605, 101607, 'vashon'],
  '11': ['vashon', 102285],
  '12': [103200],
  '13': [102285],
}

export function getMarineAreaMarkers(areaId) {
  return (markerIdsByArea[areaId] ?? []).map(id => markers[id])
}
