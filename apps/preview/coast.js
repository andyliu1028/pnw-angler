// Simplified local illustration for tile outages. Coordinates are hundredths of
// a degree relative to 47 N, 122 W. Never used to determine an area or a rule.
window.drawCoast = function(project,width,height) {
  const shores = [
    '-300,500 13,500 25,145 32,134 36,122 33,114 23,110 21,104 22,99 30,95 31,91 35,87 39,81 38,75 41,68 40,66 43,66 40,64 34,61 34,58 40,59 41,57 38,52 32,47 33,41 41,36 44,32 42,28 36,29 42,25 46,26 51,31 54,30 57,26 59,21 67,18 71,14 75,17 80,12 85,8 91,4 92,12 100,14 103,20 111,22 113,28 104,26 96,22 89,25 85,31 82,41 78,45 77,34 80,27 73,31 71,39 68,41 68,34 63,31 55,36 52,33 55,29 57,31 60,39 55,42 54,47 52,52 54,55 63,54 69,57 62,56 58,61 61,66 65,69 64,73 58,70 53,73 51,78 47,81 50,85 56,85 61,80 65,79 65,85 72,90 78,93 74,95 68,92 62,92 65,97 75,99 79,105 75,107 76,112 82,111 84,105 88,104 93,109 114,114 135,115 151,118 171,124 200,132 500,135 500,-300 -300,-300',
    '67,119 60,123 59,130 65,134 62,140 55,140 53,133 55,126 53,120 57,115 53,107 45,104 40,100 35,99 38,95 43,93 47,97 51,99 54,106 63,111 62,115',
    '52,123 47,124 44,119 39,117 37,111 39,106 43,107 48,113',
    '56,72 51,70 49,64 51,60 54,58 55,61 54,66 58,69',
    '47,52 44,50 44,44 41,41 40,38 45,39 47,37 51,36 50,42 48,45 50,50',
    '56,39 54,37 53,30 57,34',
    '29,77 25,73 25,66 23,62 22,56 22,52 24,50 27,57 28,63 26,68 30,74',
    '106,36 102,36 95,36 91,41 85,48 82,54 79,61 74,67 70,78 69,85 73,81 78,70 84,60 86,51 92,43 96,38'
  ]
  const points = row => row.split(' ').map(pair=>{
    const [x,y]=pair.split(',').map(Number)
    return project(47+y/100,-122-x/100).join(',')
  }).join(' ')
  const cities=[['Seattle',47.61,-122.33],['Tacoma',47.25,-122.44],['Everett',47.98,-122.20],['Edmonds',47.81,-122.37],['Port Townsend',48.117,-122.76],['Bremerton',47.57,-122.63],['Olympia',47.04,-122.90],['Bellevue',47.61,-122.20],['Poulsbo',47.74,-122.64],['Mukilteo',47.95,-122.30],['Gig Harbor',47.33,-122.58]]
  let placed=[]
  return '<rect width="100%" height="100%" fill="#aed9ed"/>'+shores.map((p,i)=>'<polygon points="'+points(p)+'" fill="'+(i>5?'#aed9ed':'#e2ecdf')+'" stroke="#91b6b6" stroke-width="1.2"/>').join('')+cities.map(([name,lat,lon])=>{
    const [x,y]=project(lat,lon)
    if(x<0||y<0||x>width||y>height||placed.some(([u,v])=>Math.abs(x-u)<96&&Math.abs(y-v)<22))return ''
    placed.push([x,y])
    const left=lon< -122.55||x>width-68
    return `<g transform="translate(${x},${y})" fill="#355366"><circle r="2.6"/><text x="${left?-6:6}" y="4" style="font:600 11px system-ui;text-anchor:${left?'end':'start'};paint-order:stroke;stroke:#fff;stroke-width:3px;fill:#355366">${name}</text></g>`
  }).join('')
}
