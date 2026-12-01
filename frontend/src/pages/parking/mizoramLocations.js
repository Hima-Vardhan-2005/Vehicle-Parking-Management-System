// Comprehensive dataset of towns, localities (vengs), transit hubs, and landmarks across Mizoram
export const MIZORAM_LOCATIONS = [
  // --- AIZAWL CITY (Core & Major Vengs) ---
  { name: 'Dawrpui / Bara Bazar', locality: 'Dawrpui', district: 'Aizawl', category: 'City Center & Market', lat: 23.7315, lng: 92.7179, address: 'Bara Bazar, Dawrpui, Aizawl, Mizoram' },
  { name: 'Millennium Centre Dawrpui', locality: 'Dawrpui', district: 'Aizawl', category: 'Shopping & Commercial Hub', lat: 23.7320, lng: 92.7185, address: 'Millennium Centre, Dawrpui, Aizawl, Mizoram' },
  { name: 'Zarkawt Traffic Point', locality: 'Zarkawt', district: 'Aizawl', category: 'Traffic Junction & Business', lat: 23.7378, lng: 92.7153, address: 'Sikulpuikawn Junction, Zarkawt, Aizawl, Mizoram' },
  { name: 'Chanmari West (YMA Hall)', locality: 'Chanmari', district: 'Aizawl', category: 'Commercial & Community', lat: 23.7460, lng: 92.7230, address: 'Chanmari West, Aizawl, Mizoram' },
  { name: 'Chanmari Commercial Point', locality: 'Chanmari', district: 'Aizawl', category: 'Shopping Hub', lat: 23.7445, lng: 92.7215, address: 'Main Road, Chanmari, Aizawl, Mizoram' },
  { name: 'Khatla Secretariat Complex', locality: 'Khatla', district: 'Aizawl', category: 'Administrative & Government', lat: 23.7196, lng: 92.7145, address: 'New Secretariat Road, Khatla, Aizawl, Mizoram' },
  { name: 'Khatla South Traffic Point', locality: 'Khatla South', district: 'Aizawl', category: 'Residential Hub', lat: 23.7150, lng: 92.7130, address: 'Khatla South, Aizawl, Mizoram' },
  { name: 'Mission Veng Synod & Hospital', locality: 'Mission Veng', district: 'Aizawl', category: 'Hospital & Heritage', lat: 23.7140, lng: 92.7225, address: 'Hospital Road, Mission Veng, Aizawl, Mizoram' },
  { name: 'Mission Vengthlang', locality: 'Mission Vengthlang', district: 'Aizawl', category: 'Residential & Church', lat: 23.7085, lng: 92.7210, address: 'Mission Vengthlang, Aizawl, Mizoram' },
  { name: 'Bawngkawn Junction', locality: 'Bawngkawn', district: 'Aizawl', category: 'Highway Junction & Market', lat: 23.7582, lng: 92.7351, address: 'Highway Junction, Bawngkawn, Aizawl, Mizoram' },
  { name: 'Bawngkawn South', locality: 'Bawngkawn South', district: 'Aizawl', category: 'Residential & Transit', lat: 23.7540, lng: 92.7320, address: 'Bawngkawn South, Aizawl, Mizoram' },
  { name: 'Chaltlang Viewpoint & Tourist Lodge', locality: 'Chaltlang', district: 'Aizawl', category: 'Scenic & Hospitality', lat: 23.7520, lng: 92.7280, address: 'Chaltlang, Aizawl, Mizoram' },
  { name: 'Chaltlang Lily Veng', locality: 'Chaltlang Lily Veng', district: 'Aizawl', category: 'Residential', lat: 23.7560, lng: 92.7295, address: 'Lily Veng, Chaltlang, Aizawl, Mizoram' },
  { name: 'Kulikawn General Hospital Point', locality: 'Kulikawn', district: 'Aizawl', category: 'Hospital & Transit', lat: 23.6980, lng: 92.7190, address: 'Kulikawn Main Road, Aizawl, Mizoram' },
  { name: 'Kulikawn West', locality: 'Kulikawn West', district: 'Aizawl', category: 'Residential', lat: 23.6950, lng: 92.7160, address: 'Kulikawn West, Aizawl, Mizoram' },
  { name: 'Ramhlun North Complex', locality: 'Ramhlun North', district: 'Aizawl', category: 'Residential & Sports', lat: 23.7535, lng: 92.7410, address: 'Ramhlun North, Aizawl, Mizoram' },
  { name: 'Ramhlun Venglai', locality: 'Ramhlun Venglai', district: 'Aizawl', category: 'Residential Hub', lat: 23.7480, lng: 92.7380, address: 'Ramhlun Venglai, Aizawl, Mizoram' },
  { name: 'Ramhlun South', locality: 'Ramhlun South', district: 'Aizawl', category: 'Commercial & Residential', lat: 23.7420, lng: 92.7350, address: 'Ramhlun South, Aizawl, Mizoram' },
  { name: 'Ramhlun Sports Complex', locality: 'Ramhlun', district: 'Aizawl', category: 'Sports Arena', lat: 23.7505, lng: 92.7430, address: 'Sports Complex Road, Ramhlun, Aizawl, Mizoram' },
  { name: 'Electric Veng Traffic Junction', locality: 'Electric Veng', district: 'Aizawl', category: 'Commercial & Substation', lat: 23.7410, lng: 92.7210, address: 'Electric Veng, Aizawl, Mizoram' },
  { name: 'Tuikual South', locality: 'Tuikual South', district: 'Aizawl', category: 'Residential', lat: 23.7290, lng: 92.7130, address: 'Tuikual South, Aizawl, Mizoram' },
  { name: 'Tuikual North', locality: 'Tuikual North', district: 'Aizawl', category: 'Residential & Offices', lat: 23.7340, lng: 92.7140, address: 'Tuikual North, Aizawl, Mizoram' },
  { name: 'Chhinga Veng Market Area', locality: 'Chhinga Veng', district: 'Aizawl', category: 'Market & Residential', lat: 23.7360, lng: 92.7215, address: 'Chhinga Veng, Aizawl, Mizoram' },
  { name: 'Saron Veng', locality: 'Saron Veng', district: 'Aizawl', category: 'Residential & Church', lat: 23.7385, lng: 92.7240, address: 'Saron Veng, Aizawl, Mizoram' },
  { name: 'Tuithiang Veng', locality: 'Tuithiang', district: 'Aizawl', category: 'Residential', lat: 23.7265, lng: 92.7220, address: 'Tuithiang Veng, Aizawl, Mizoram' },
  { name: 'College Veng (Pachhunga University College)', locality: 'College Veng', district: 'Aizawl', category: 'University Campus', lat: 23.7120, lng: 92.7310, address: 'PUC Gate, College Veng, Aizawl, Mizoram' },
  { name: 'ITI Veng Industrial Area', locality: 'ITI Veng', district: 'Aizawl', category: 'Technical Institute & Transit', lat: 23.7020, lng: 92.7360, address: 'ITI Veng, Aizawl, Mizoram' },
  { name: 'Zemabawk Highway Hub', locality: 'Zemabawk', district: 'Aizawl', category: 'National Highway Transit', lat: 23.7640, lng: 92.7530, address: 'NH-54 Gate, Zemabawk, Aizawl, Mizoram' },
  { name: 'Zemabawk North Cancer Hospital', locality: 'Zemabawk North', district: 'Aizawl', category: 'Medical Speciality', lat: 23.7690, lng: 92.7580, address: 'Zemabawk North, Aizawl, Mizoram' },
  { name: 'Thuampui Helipad & ISBT Terminal', locality: 'Thuampui', district: 'Aizawl', category: 'Inter-State Bus Terminal', lat: 23.7680, lng: 92.7480, address: 'ISBT Thuampui, Aizawl, Mizoram' },
  { name: 'Zuangtui Industrial Estate', locality: 'Zuangtui', district: 'Aizawl', category: 'Industrial & Warehouses', lat: 23.7810, lng: 92.7420, address: 'Zuangtui Industrial Area, Aizawl, Mizoram' },
  { name: 'Durtlang Hills Hospital', locality: 'Durtlang', district: 'Aizawl', category: 'Hospital & Viewpoint', lat: 23.7890, lng: 92.7380, address: 'Synod Hospital Road, Durtlang, Aizawl, Mizoram' },
  { name: 'Durtlang Leitan', locality: 'Durtlang Leitan', district: 'Aizawl', category: 'Residential Suburb', lat: 23.7960, lng: 92.7390, address: 'Durtlang Leitan, Aizawl, Mizoram' },
  { name: 'Durtlang North', locality: 'Durtlang North', district: 'Aizawl', category: 'Residential', lat: 23.8050, lng: 92.7410, address: 'Durtlang North, Aizawl, Mizoram' },
  { name: 'Muanna Veng', locality: 'Muanna Veng', district: 'Aizawl', category: 'Residential', lat: 23.7750, lng: 92.7370, address: 'Muanna Veng, Aizawl, Mizoram' },
  { name: 'Selesih Veterinary College Campus', locality: 'Selesih', district: 'Aizawl', category: 'Academic Campus', lat: 23.8200, lng: 92.7450, address: 'Central Agricultural University, Selesih, Mizoram' },
  { name: 'Luangmual Government Complex', locality: 'Luangmual', district: 'Aizawl', category: 'Government & Residential', lat: 23.7380, lng: 92.6890, address: 'Luangmual, Aizawl, Mizoram' },
  { name: 'Luangmual Chhangurkawn', locality: 'Luangmual', district: 'Aizawl', category: 'Transit Node', lat: 23.7420, lng: 92.6930, address: 'Chhangurkawn, Luangmual, Aizawl, Mizoram' },
  { name: 'Vaivakawn Junction', locality: 'Vaivakawn', district: 'Aizawl', category: 'Major Traffic Junction', lat: 23.7435, lng: 92.7090, address: 'Vaivakawn Point, Aizawl, Mizoram' },
  { name: 'Chawlhmun Tourist Centre', locality: 'Chawlhmun', district: 'Aizawl', category: 'Recreation & Residential', lat: 23.7470, lng: 92.6970, address: 'Chawlhmun, Aizawl, Mizoram' },
  { name: 'Tanhril (Mizoram University MZU Gate)', locality: 'Tanhril', district: 'Aizawl', category: 'Central University Campus', lat: 23.7360, lng: 92.6640, address: 'MZU Main Campus Gate, Tanhril, Aizawl, Mizoram' },
  { name: 'Tuivamit', locality: 'Tuivamit', district: 'Aizawl', category: 'Residential Hub', lat: 23.7490, lng: 92.6820, address: 'Tuivamit, Aizawl, Mizoram' },
  { name: 'Phunchawng River Road', locality: 'Phunchawng', district: 'Aizawl', category: 'Transit & Warehouses', lat: 23.7620, lng: 92.6710, address: 'Phunchawng, Aizawl, Mizoram' },
  { name: 'Rangvamual Gate', locality: 'Rangvamual', district: 'Aizawl', category: 'Transit Checkpost', lat: 23.7580, lng: 92.6890, address: 'Rangvamual, Aizawl, Mizoram' },
  { name: 'Hunthar Veng', locality: 'Hunthar', district: 'Aizawl', category: 'Residential & Main Highway', lat: 23.7490, lng: 92.7050, address: 'Hunthar Veng, Aizawl, Mizoram' },
  { name: 'Edenthar Veng', locality: 'Edenthar', district: 'Aizawl', category: 'Residential', lat: 23.7540, lng: 92.7120, address: 'Edenthar, Aizawl, Mizoram' },
  { name: 'Dinthar Traffic Point', locality: 'Dinthar', district: 'Aizawl', category: 'Market & Residential', lat: 23.7380, lng: 92.7110, address: 'Dinthar, Aizawl, Mizoram' },
  { name: 'Zonuam Veng', locality: 'Zonuam', district: 'Aizawl', category: 'Residential Hub', lat: 23.7270, lng: 92.6980, address: 'Zonuam, Aizawl, Mizoram' },
  { name: 'Chawnpui', locality: 'Chawnpui', district: 'Aizawl', category: 'Residential Area', lat: 23.7340, lng: 92.7020, address: 'Chawnpui Veng, Aizawl, Mizoram' },
  { name: 'Armed Veng North', locality: 'Armed Veng North', district: 'Aizawl', category: 'Police & Residential', lat: 23.7290, lng: 92.7380, address: 'Armed Veng North, Aizawl, Mizoram' },
  { name: 'Armed Veng South', locality: 'Armed Veng South', district: 'Aizawl', category: 'Residential & Sports', lat: 23.7230, lng: 92.7410, address: 'Armed Veng South, Aizawl, Mizoram' },
  { name: 'Republic Veng', locality: 'Republic Veng', district: 'Aizawl', category: 'Commercial & Offices', lat: 23.7240, lng: 92.7190, address: 'Republic Veng, Aizawl, Mizoram' },
  { name: 'Republic Vengthlang', locality: 'Republic Vengthlang', district: 'Aizawl', category: 'Residential', lat: 23.7190, lng: 92.7195, address: 'Republic Vengthlang, Aizawl, Mizoram' },
  { name: 'Venghnuai', locality: 'Venghnuai', district: 'Aizawl', category: 'Residential Suburb', lat: 23.7110, lng: 92.7260, address: 'Venghnuai, Aizawl, Mizoram' },
  { name: 'Salem Veng', locality: 'Salem Veng', district: 'Aizawl', category: 'Residential', lat: 23.7060, lng: 92.7230, address: 'Salem Veng, Aizawl, Mizoram' },
  { name: 'Dam Veng', locality: 'Dam Veng', district: 'Aizawl', category: 'Residential', lat: 23.7280, lng: 92.7250, address: 'Dam Veng, Aizawl, Mizoram' },
  { name: 'Bungkawn Junction', locality: 'Bungkawn', district: 'Aizawl', category: 'Major Commercial Junction', lat: 23.7230, lng: 92.7120, address: 'Bungkawn, Aizawl, Mizoram' },
  { name: 'Maubawk Veng', locality: 'Maubawk', district: 'Aizawl', category: 'Residential & Ridge', lat: 23.7100, lng: 92.7090, address: 'Maubawk, Aizawl, Mizoram' },
  { name: 'Melthum Suburb', locality: 'Melthum', district: 'Aizawl', category: 'Southern Highway Transit', lat: 23.6840, lng: 92.7160, address: 'Melthum, Aizawl, Mizoram' },
  { name: 'Hlimen Landmark Point', locality: 'Hlimen', district: 'Aizawl', category: 'Residential & Quarry', lat: 23.6690, lng: 92.7140, address: 'Hlimen, Aizawl, Mizoram' },
  { name: 'Zotlang Veng', locality: 'Zotlang', district: 'Aizawl', category: 'Residential & Television Tower', lat: 23.7430, lng: 92.6860, address: 'Zotlang, Aizawl, Mizoram' },
  { name: 'Falkland Veng', locality: 'Falkland', district: 'Aizawl', category: 'Suburban Hill', lat: 23.7590, lng: 92.7610, address: 'Falkland, Aizawl, Mizoram' },
  { name: 'Aizawl Venglai', locality: 'Aizawl Venglai', district: 'Aizawl', category: 'Central Residential', lat: 23.7380, lng: 92.7220, address: 'Aizawl Venglai, Mizoram' },
  { name: 'Ramthar Veng', locality: 'Ramthar', district: 'Aizawl', category: 'Residential & Streams', lat: 23.7440, lng: 92.7300, address: 'Ramthar, Aizawl, Mizoram' },
  { name: 'Laipuitlang Hill', locality: 'Laipuitlang', district: 'Aizawl', category: 'Ridge Viewpoint & Offices', lat: 23.7485, lng: 92.7250, address: 'Laipuitlang, Aizawl, Mizoram' },
  { name: 'Chite Veng River Basin', locality: 'Chite', district: 'Aizawl', category: 'Valley & Residential', lat: 23.7340, lng: 92.7480, address: 'Chite Veng, Aizawl, Mizoram' },
  { name: 'Bethlehem Veng', locality: 'Bethlehem', district: 'Aizawl', category: 'Residential & Heritage', lat: 23.7180, lng: 92.7270, address: 'Bethlehem Veng, Aizawl, Mizoram' },
  { name: 'Bethlehem Vengthlang', locality: 'Bethlehem Vengthlang', district: 'Aizawl', category: 'Residential', lat: 23.7150, lng: 92.7290, address: 'Bethlehem Vengthlang, Aizawl, Mizoram' },
  { name: 'Tlangnuam', locality: 'Tlangnuam', district: 'Aizawl', category: 'Sub-district Block & Hub', lat: 23.6920, lng: 92.7150, address: 'Tlangnuam, Aizawl, Mizoram' },

  // --- SATELLITE TOWNS & AIZAWL DISTRICT OUTSKIRTS ---
  { name: 'Sairang Railway Station & Town', locality: 'Sairang', district: 'Aizawl', category: 'Railway Terminus & Transit Hub', lat: 23.7980, lng: 92.6580, address: 'Sairang Town, Aizawl District, Mizoram' },
  { name: 'Lengpui Airport Terminal', locality: 'Lengpui', district: 'Mamit', category: 'Airport & Aviation Hub', lat: 23.8407, lng: 92.6192, address: 'Lengpui Airport, Mizoram' },
  { name: 'Sihphir Town Market', locality: 'Sihphir', district: 'Aizawl', category: 'Highway Town', lat: 23.8290, lng: 92.7530, address: 'Sihphir, Aizawl District, Mizoram' },
  { name: 'Lungdai Town', locality: 'Lungdai', district: 'Aizawl', category: 'Northern Highway Town', lat: 23.8820, lng: 92.7680, address: 'Lungdai, Aizawl District, Mizoram' },
  { name: 'Darlawn Sub-Division Hub', locality: 'Darlawn', district: 'Aizawl', category: 'Town & Sub-Division Headquarters', lat: 24.0180, lng: 92.9120, address: 'Darlawn, Aizawl District, Mizoram' },
  { name: 'Aibawk Eco-Tourism Hub', locality: 'Aibawk', district: 'Aizawl', category: 'Hill Town & Tourism', lat: 23.5420, lng: 92.6840, address: 'Aibawk, Aizawl District, Mizoram' },
  { name: 'Thingsulthliah Town', locality: 'Thingsulthliah', district: 'Aizawl', category: 'Market Town & Waterfalls', lat: 23.6820, lng: 92.9340, address: 'Thingsulthliah, Mizoram' },
  { name: 'Hmuifang Tourist Resort', locality: 'Hmuifang', district: 'Aizawl', category: 'Peak & Forest Tourism', lat: 23.4540, lng: 92.7520, address: 'Hmuifang Mountain, Mizoram' },
  { name: 'Reiek Peak & Tourist Heritage Village', locality: 'Reiek', district: 'Mamit', category: 'Eco Heritage & Tourism', lat: 23.6870, lng: 92.6030, address: 'Reiek Heritage Village, Mizoram' },

  // --- LUNGLEI DISTRICT (Southern Capital) ---
  { name: 'Lunglei Bazar Veng (District Capital)', locality: 'Bazar Veng', district: 'Lunglei', category: 'District Headquarters & Commercial', lat: 22.8875, lng: 92.7380, address: 'Main Bazar, Lunglei, Mizoram' },
  { name: 'Lunglei Venglai', locality: 'Venglai', district: 'Lunglei', category: 'Residential & Central Hub', lat: 22.8930, lng: 92.7420, address: 'Venglai, Lunglei, Mizoram' },
  { name: 'Lunglei Chanmari', locality: 'Chanmari', district: 'Lunglei', category: 'Commercial Center', lat: 22.8990, lng: 92.7450, address: 'Chanmari, Lunglei, Mizoram' },
  { name: 'Lunglei Rahsi Veng', locality: 'Rahsi Veng', district: 'Lunglei', category: 'Transit Node', lat: 22.8790, lng: 92.7310, address: 'Rahsi Veng, Lunglei, Mizoram' },
  { name: 'Lunglei Farm Veng', locality: 'Farm Veng', district: 'Lunglei', category: 'Agricultural & Institutional', lat: 22.8720, lng: 92.7260, address: 'Farm Veng, Lunglei, Mizoram' },
  { name: 'Tlabung Border Sub-Division (Demagiri)', locality: 'Tlabung', district: 'Lunglei', category: 'Indo-Bangladesh Border Trade', lat: 22.8970, lng: 92.4890, address: 'Tlabung Town, Lunglei District, Mizoram' },

  // --- CHAMPHAI DISTRICT (Eastern Border & Trade Gateway) ---
  { name: 'Champhai Vengthlang Main Bazar', locality: 'Vengthlang', district: 'Champhai', category: 'Indo-Myanmar Border Trading Hub', lat: 23.4750, lng: 93.3280, address: 'Main Bazar, Champhai, Mizoram' },
  { name: 'Champhai Kahrawt', locality: 'Kahrawt', district: 'Champhai', category: 'Residential & Business', lat: 23.4790, lng: 93.3320, address: 'Kahrawt, Champhai, Mizoram' },
  { name: 'Champhai Kanan Veng', locality: 'Kanan Veng', district: 'Champhai', category: 'Residential', lat: 23.4680, lng: 93.3230, address: 'Kanan Veng, Champhai, Mizoram' },
  { name: 'Zokhawthar International Border Gate', locality: 'Zokhawthar', district: 'Champhai', category: 'International Border Checkpost & Customs', lat: 23.3640, lng: 93.3850, address: 'Zokhawthar Border Gate, Champhai, Mizoram' },

  // --- KOLASIB DISTRICT (Northern Gateway via Assam / Silchar) ---
  { name: 'Kolasib Venglai Commercial Center', locality: 'Venglai', district: 'Kolasib', category: 'District Headquarters & Market', lat: 24.2280, lng: 92.6780, address: 'Main Road, Kolasib, Mizoram' },
  { name: 'Kolasib Diakkawn Transit Hub', locality: 'Diakkawn', district: 'Kolasib', category: 'Highway Intersection & Fuel Terminal', lat: 24.2340, lng: 92.6840, address: 'Diakkawn, Kolasib, Mizoram' },
  { name: 'Vairengte Border Gateway Checkpost', locality: 'Vairengte', district: 'Kolasib', category: 'State Border Highway Entry Gate', lat: 24.5020, lng: 92.7610, address: 'NH-54 Entry Gate, Vairengte, Mizoram' },
  { name: 'Bairabi Railhead & Town', locality: 'Bairabi', district: 'Kolasib', category: 'Rail Goods Depot & River Terminal', lat: 24.1860, lng: 92.5340, address: 'Bairabi Station Road, Kolasib, Mizoram' },

  // --- SERCHHIP DISTRICT (Central Mizoram) ---
  { name: 'Serchhip Bazar Veng', locality: 'Bazar Veng', district: 'Serchhip', category: 'District Headquarters & Paragliding Hub', lat: 23.3100, lng: 92.8520, address: 'Bazar Veng, Serchhip, Mizoram' },
  { name: 'Serchhip New Serchhip', locality: 'New Serchhip', district: 'Serchhip', category: 'Administrative Complex', lat: 23.3240, lng: 92.8630, address: 'New Serchhip, Mizoram' },
  { name: 'Thenzawl Handloom & Vantawng Falls Gateway', locality: 'Thenzawl', district: 'Serchhip', category: 'Handloom Capital & Eco-Tourism', lat: 23.3140, lng: 92.7580, address: 'Thenzawl Main Road, Serchhip District, Mizoram' },
  { name: 'North Vanlaiphai Town', locality: 'N. Vanlaiphai', district: 'Serchhip', category: 'Historical & Horticultural Center', lat: 23.1360, lng: 93.0640, address: 'North Vanlaiphai, Mizoram' },

  // --- MAMIT DISTRICT (Western Mizoram & Wildlife) ---
  { name: 'Mamit Vengthar District Center', locality: 'Vengthar', district: 'Mamit', category: 'District Headquarters', lat: 23.9290, lng: 92.4920, address: 'Mamit Town Center, Mizoram' },
  { name: 'Zawlnuam Agriculture Town', locality: 'Zawlnuam', district: 'Mamit', category: 'Border Agricultural Hub', lat: 24.1290, lng: 92.3480, address: 'Zawlnuam, Mamit District, Mizoram' },
  { name: 'Dampa Tiger Reserve Gateway (Teirei)', locality: 'Dampa', district: 'Mamit', category: 'Wildlife Sanctuary & Forest Gate', lat: 23.6820, lng: 92.4160, address: 'Dampa Tiger Reserve Gate, Mamit, Mizoram' },

  // --- SIAHA DISTRICT (Mara Autonomous District Council) ---
  { name: 'Siaha Meisatla (MADC Headquarters)', locality: 'Meisatla', district: 'Siaha', category: 'Autonomous Council Capital & Market', lat: 22.4890, lng: 92.9770, address: 'Main Bazar, Siaha, Mizoram' },
  { name: 'Siaha Council Veng', locality: 'Council Veng', district: 'Siaha', category: 'Council Administrative Secretariat', lat: 22.4940, lng: 92.9810, address: 'Council Veng, Siaha, Mizoram' },
  { name: 'Palak Dil Lake Gateway (Phura)', locality: 'Phura', district: 'Siaha', category: 'Largest Natural Lake Destination', lat: 22.2030, lng: 92.8940, address: 'Phura, Siaha District, Mizoram' },

  // --- LAWNGTLAI DISTRICT (Lai Autonomous District Council) ---
  { name: 'Lawngtlai Bazar Veng', locality: 'Bazar Veng', district: 'Lawngtlai', category: 'Lai Council Capital & Highway Gateway', lat: 22.5280, lng: 92.8940, address: 'Main Road, Lawngtlai, Mizoram' },
  { name: 'Lawngtlai Council Veng', locality: 'Council Veng', district: 'Lawngtlai', category: 'Administrative Hub', lat: 22.5320, lng: 92.8980, address: 'LADC Complex, Lawngtlai, Mizoram' },
  { name: 'Kaladan Multi-Modal Transit Gateway (Zochachhuah)', locality: 'Zochachhuah', district: 'Lawngtlai', category: 'International Strategic Transit Hub', lat: 22.1890, lng: 92.9460, address: 'Border Checkpost, Lawngtlai, Mizoram' },

  // --- SAITUAL DISTRICT ---
  { name: 'Saitual Town Market & District Center', locality: 'Venglai', district: 'Saitual', category: 'District Headquarters & Commercial', lat: 23.6880, lng: 92.9640, address: 'Saitual Town, Mizoram' },
  { name: 'Keifang Junction', locality: 'Keifang', district: 'Saitual', category: 'Highway Fork & Transit', lat: 23.6740, lng: 92.9510, address: 'Keifang, Saitual District, Mizoram' },
  { name: 'Tamdil Lake Tourist Resort', locality: 'Tamdil', district: 'Saitual', category: 'Lake Tourism & Recreation', lat: 23.7380, lng: 92.9520, address: 'Tamdil Lake, Saitual District, Mizoram' },

  // --- KHAWZAWL DISTRICT ---
  { name: 'Khawzawl Vengthar District Center', locality: 'Vengthar', district: 'Khawzawl', category: 'District Headquarters & Transit', lat: 23.5350, lng: 93.1840, address: 'Khawzawl Main Town, Mizoram' },
  { name: 'Khawzawl Zaingen', locality: 'Zaingen', district: 'Khawzawl', category: 'Commercial Node', lat: 23.5390, lng: 93.1880, address: 'Zaingen, Khawzawl, Mizoram' },

  // --- HNAHTHIAL DISTRICT ---
  { name: 'Hnahthial Bazar Veng', locality: 'Bazar Veng', district: 'Hnahthial', category: 'District Headquarters & Agricultural', lat: 22.9680, lng: 92.9280, address: 'Hnahthial Town, Mizoram' },
  { name: 'Hnahthial Venglai', locality: 'Venglai', district: 'Hnahthial', category: 'Residential Hub', lat: 22.9730, lng: 92.9320, address: 'Hnahthial Venglai, Mizoram' }
];
