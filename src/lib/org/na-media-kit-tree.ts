/**
 * Remote Air Service — North America Wing organizational tree
 * Source: RAS Media Kit V.1 (Organizational Structure page).
 */

export type MediaKitFlightSeed = { name: string };
export type MediaKitSquadronSeed = {
  code: string;
  name: string;
  regionCode?: string;
  flights: string[];
};
export type MediaKitGroupSeed = {
  code: string;
  name: string;
  squadrons: MediaKitSquadronSeed[];
};

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function squadron(
  name: string,
  regionCode: string | undefined,
  cities: string[],
): MediaKitSquadronSeed {
  return {
    code: slug(name.replace(/\s+Squadron$/i, "")),
    name: name.endsWith("Squadron") ? name : `${name} Squadron`,
    regionCode,
    flights: cities,
  };
}

/** Full Media Kit tree: 5 groups, 64 squadrons, 320 flights. */
export const NA_MEDIA_KIT_GROUPS: MediaKitGroupSeed[] = [
  {
    code: "northwest",
    name: "Northwest Group",
    squadrons: [
      squadron("Alaska", "AK", ["Anchorage", "Fairbanks", "Juneau", "Wasilla", "Sitka"]),
      squadron("Washington", "WA", ["Seattle", "Spokane", "Tacoma", "Vancouver", "Bellevue"]),
      squadron("Oregon", "OR", ["Portland", "Salem", "Eugene", "Gresham", "Hillsboro"]),
      squadron("Idaho", "ID", ["Boise", "Meridian", "Nampa", "Idaho Falls", "Caldwell"]),
      squadron("Montana", "MT", ["Billings", "Missoula", "Great Falls", "Bozeman", "Butte"]),
      squadron("Wyoming", "WY", ["Cheyenne", "Casper", "Gillette", "Laramie", "Rock Springs"]),
      squadron("British Columbia", "BC", ["Vancouver", "Surrey", "Burnaby", "Richmond", "Abbotsford"]),
      squadron("Alberta", "AB", ["Calgary", "Edmonton", "Red Deer", "Lethbridge", "St. Albert"]),
      squadron("Saskatchewan", "SK", ["Saskatoon", "Regina", "Prince Albert", "Moose Jaw", "Swift Current"]),
    ],
  },
  {
    code: "southwest",
    name: "Southwest Group",
    squadrons: [
      squadron("Hawaii", "HI", ["Honolulu", "East Honolulu", "Pearl City", "Hilo", "Waipahu"]),
      squadron("California", "CA", ["Los Angeles", "San Diego", "San Jose", "San Francisco", "Fresno"]),
      squadron("Nevada", "NV", ["Las Vegas", "Henderson", "Reno", "North Las Vegas", "Sparks"]),
      squadron("Utah", "UT", ["Salt Lake City", "West Valley City", "West Jordan", "Provo", "Orem"]),
      squadron("Arizona", "AZ", ["Phoenix", "Tucson", "Mesa", "Chandler", "Gilbert"]),
      squadron("Colorado", "CO", ["Denver", "Colorado Springs", "Aurora", "Fort Collins", "Lakewood"]),
      squadron("New Mexico", "NM", ["Albuquerque", "Las Cruces", "Rio Rancho", "Santa Fe", "Roswell"]),
      squadron("Oklahoma", "OK", ["Oklahoma City", "Tulsa", "Norman", "Broken Arrow", "Edmond"]),
      squadron("Texas", "TX", ["Houston", "San Antonio", "Dallas", "Austin", "Fort Worth"]),
    ],
  },
  {
    code: "central",
    name: "Central Group",
    squadrons: [
      squadron("North Dakota", "ND", ["Fargo", "Bismarck", "Grand Forks", "Minot", "West Fargo"]),
      squadron("South Dakota", "SD", ["Sioux Falls", "Rapid City", "Aberdeen", "Brookings", "Watertown"]),
      squadron("Nebraska", "NE", ["Omaha", "Lincoln", "Bellevue", "Grand Island", "Kearney"]),
      squadron("Kansas", "KS", ["Wichita", "Overland Park", "Kansas City", "Olathe", "Topeka"]),
      squadron("Wisconsin", "WI", ["Milwaukee", "Madison", "Green Bay", "Kenosha", "Racine"]),
      squadron("Illinois", "IL", ["Chicago", "Aurora", "Joliet", "Naperville", "Rockford"]),
      squadron("Minnesota", "MN", ["Minneapolis", "St. Paul", "Rochester", "Bloomington", "Duluth"]),
      squadron("Iowa", "IA", ["Des Moines", "Cedar Rapids", "Davenport", "Sioux City", "Iowa City"]),
      squadron("Missouri", "MO", ["Kansas City", "St. Louis", "Springfield", "Columbia", "Independence"]),
      squadron("Arkansas", "AR", ["Little Rock", "Fayetteville", "Fort Smith", "Springdale", "Jonesboro"]),
      squadron("Louisiana", "LA", ["New Orleans", "Baton Rouge", "Shreveport", "Lafayette", "Lake Charles"]),
      squadron("Manitoba", "MB", ["Winnipeg", "Brandon", "Steinbach", "Winkler", "Portage la Prairie"]),
      squadron("Ontario", "ON", ["Toronto", "Ottawa", "Mississauga", "Brampton", "Hamilton"]),
      squadron("Quebec", "QC", ["Montreal", "Quebec City", "Laval", "Gatineau", "Longueuil"]),
    ],
  },
  {
    code: "northeast",
    name: "North East Group",
    squadrons: [
      squadron("Indiana", "IN", ["Indianapolis", "Fort Wayne", "Evansville", "South Bend", "Carmel"]),
      squadron("Ohio", "OH", ["Columbus", "Cleveland", "Cincinnati", "Toledo", "Akron"]),
      squadron("Michigan", "MI", ["Detroit", "Grand Rapids", "Warren", "Sterling Heights", "Ann Arbor"]),
      squadron("Pennsylvania", "PA", ["Philadelphia", "Pittsburgh", "Allentown", "Reading", "Erie"]),
      squadron("Maryland", "MD", ["Baltimore", "Frederick", "Gaithersburg", "Rockville", "Bowie"]),
      squadron("Delaware", "DE", ["Wilmington", "Dover", "Newark", "Middletown", "Smyrna"]),
      squadron("New Jersey", "NJ", ["Newark", "Jersey City", "Paterson", "Elizabeth", "Lakewood Township"]),
      squadron("New York", "NY", ["New York City", "Buffalo", "Yonkers", "Rochester", "Syracuse"]),
      squadron("Connecticut", "CT", ["Bridgeport", "Stamford", "New Haven", "Hartford", "Waterbury"]),
      squadron("Rhode Island", "RI", ["Providence", "Cranston", "Warwick", "Pawtucket", "East Providence"]),
      squadron("Massachusetts", "MA", ["Boston", "Worcester", "Springfield", "Cambridge", "Lowell"]),
      squadron("New Hampshire", "NH", ["Manchester", "Nashua", "Concord", "Derry", "Rochester"]),
      squadron("Vermont", "VT", ["Burlington", "South Burlington", "Rutland", "Essex Junction", "Barre"]),
      squadron("Maine", "ME", ["Portland", "Lewiston", "Bangor", "South Portland", "Auburn"]),
      squadron("New Brunswick", "NB", ["Moncton", "Saint John", "Fredericton", "Dieppe", "Riverview"]),
      squadron("Nova Scotia", "NS", ["Halifax", "Cape Breton", "Kings", "Colchester", "Lunenburg"]),
      squadron("Prince Edward Island", "PE", ["Charlottetown", "Summerside", "Stratford", "Cornwall", "Three Rivers"]),
      squadron("Newfoundland and Labrador", "NL", ["St. John's", "Conception Bay South", "Mount Pearl", "Paradise", "Corner Brook"]),
      squadron("Yukon", "YT", ["Whitehorse", "Dawson City", "Watson Lake", "Haines Junction", "Carmacks"]),
      squadron("Northwest Territories", "NT", ["Yellowknife", "Hay River", "Inuvik", "Fort Smith", "Behchoko"]),
      squadron("Nunavut", "NU", ["Iqaluit", "Rankin Inlet", "Arviat", "Baker Lake", "Igloolik"]),
    ],
  },
  {
    code: "southeast",
    name: "Southeast Group",
    squadrons: [
      squadron("West Virginia", "WV", ["Charleston", "Huntington", "Morgantown", "Parkersburg", "Wheeling"]),
      squadron("Virginia", "VA", ["Virginia Beach", "Chesapeake", "Norfolk", "Richmond", "Newport News"]),
      squadron("Kentucky", "KY", ["Louisville", "Lexington", "Bowling Green", "Owensboro", "Covington"]),
      squadron("Tennessee", "TN", ["Nashville", "Memphis", "Knoxville", "Chattanooga", "Clarksville"]),
      squadron("North Carolina", "NC", ["Charlotte", "Raleigh", "Greensboro", "Durham", "Winston-Salem"]),
      squadron("South Carolina", "SC", ["Charleston", "Columbia", "North Charleston", "Mount Pleasant", "Rock Hill"]),
      squadron("Mississippi", "MS", ["Jackson", "Gulfport", "Southaven", "Biloxi", "Hattiesburg"]),
      squadron("Alabama", "AL", ["Huntsville", "Birmingham", "Montgomery", "Mobile", "Tuscaloosa"]),
      squadron("Georgia", "GA", ["Atlanta", "Columbus", "Augusta", "Macon", "Savannah"]),
      squadron("Florida", "FL", ["Jacksonville", "Miami", "Tampa", "Orlando", "St. Petersburg"]),
      squadron("Puerto Rico", "PR", ["San Juan", "Bayamon", "Carolina", "Ponce", "Caguas"]),
    ],
  },
];

export function mediaKitTreeCounts(groups = NA_MEDIA_KIT_GROUPS) {
  const squadronCount = groups.reduce((sum, g) => sum + g.squadrons.length, 0);
  const flightCount = groups.reduce(
    (sum, g) => sum + g.squadrons.reduce((s, sq) => s + sq.flights.length, 0),
    0,
  );
  return {
    groups: groups.length,
    squadrons: squadronCount,
    flights: flightCount,
  };
}
