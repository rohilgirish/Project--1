/** Original synthetic data, not observations from the linked institutions. */
export interface LabCase { id:string; discipline:string; title:string; fields:string[]; formula:string; unit:string; target:number; tolerance:number; toleranceKind:'absolute'|'percent'; baseline:number[]; anomaly?:number[]; note:string; source:string; }
import { advancedCases, calculateAdvanced } from './advancedCases';
export const labCases: LabCase[] = [
  {
    "id": "LAB-001",
    "discipline": "Physics & Optical Sciences",
    "title": "Pendulum gravity calibration",
    "fields": [
      "Length (m)",
      "Period (s)"
    ],
    "formula": "4Ï€Â²L/TÂ²",
    "unit": "m/sÂ²",
    "target": 9.81,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.8,
      1.794
    ],
    "note": "Notebook says period is the time for ten oscillations; verify whether it was divided by ten.",
    "source": "https://kirkmcd.princeton.edu/examples/"
  },
  {
    "id": "LAB-002",
    "discipline": "Physics & Optical Sciences",
    "title": "Spring stiffness and Hookeâ€™s law",
    "fields": [
      "Force (N)",
      "Extension (m)"
    ],
    "formula": "F/x",
    "unit": "N/m",
    "target": 100,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      2,
      0.02
    ],
    "note": "Scale zero was recorded before attaching the hanger; tare is missing.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-003",
    "discipline": "Physics & Optical Sciences",
    "title": "Converging lens focal length",
    "fields": [
      "Object distance (cm)",
      "Image distance (cm)"
    ],
    "formula": "uv/(u+v)",
    "unit": "cm",
    "target": 10,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      30,
      15
    ],
    "note": "Image distance may have been measured from the bench origin, not the lens.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-004",
    "discipline": "Physics & Optical Sciences",
    "title": "Diffraction grating wavelength",
    "fields": [
      "Grating spacing (Âµm)",
      "Angle (degrees)",
      "Order"
    ],
    "formula": "1000d sinÎ¸/m",
    "unit": "nm",
    "target": 500,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      2,
      14.4775,
      1
    ],
    "note": "Image label says second-order peak while the table records first order.",
    "source": "https://kirkmcd.princeton.edu/examples/"
  },
  {
    "id": "LAB-005",
    "discipline": "Physics & Optical Sciences",
    "title": "Snellâ€™s law refractive index",
    "fields": [
      "Incidence angle (degrees)",
      "Refraction angle (degrees)"
    ],
    "formula": "sin i/sin r",
    "unit": "",
    "target": 1.5,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      45,
      28.1255
    ],
    "note": "Angles in the sketch may be measured from the surface instead of the normal.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-006",
    "discipline": "Physics & Optical Sciences",
    "title": "Standing-wave speed",
    "fields": [
      "Frequency (Hz)",
      "Wavelength (m)"
    ],
    "formula": "fÎ»",
    "unit": "m/s",
    "target": 60,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      120,
      0.5
    ],
    "note": "Notebook labels the distance between adjacent nodes as a full wavelength.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-007",
    "discipline": "Physics & Optical Sciences",
    "title": "Thermal expansion coefficient",
    "fields": [
      "Original length (m)",
      "Extension (mm)",
      "Temperature change (K)"
    ],
    "formula": "1000Î”L/(LÎ”T)",
    "unit": "Âµm/(m K)",
    "target": 23,
    "tolerance": 8,
    "toleranceKind": "percent",
    "baseline": [
      1,
      0.92,
      40
    ],
    "note": "Temperature log does not identify the equilibrium reading.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-008",
    "discipline": "Physics & Optical Sciences",
    "title": "Density by displacement",
    "fields": [
      "Mass (g)",
      "Initial volume (mL)",
      "Final volume (mL)"
    ],
    "formula": "m/(Vâ‚‚âˆ’Vâ‚)",
    "unit": "g/cmÂ³",
    "target": 2.7,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      54,
      50,
      70
    ],
    "note": "Meniscus photograph annotation differs from the final recorded volume.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-009",
    "discipline": "Electronics & Electrical Engineering",
    "title": "RC discharge time constant",
    "fields": [
      "Initial voltage (V)",
      "Voltage at t (V)",
      "Elapsed time (ms)"
    ],
    "formula": "âˆ’t/ln(V/Vâ‚€)",
    "unit": "ms",
    "target": 10,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      5,
      1.839397,
      10
    ],
    "note": "Scope cursor is positioned at a different trigger event from the notebook timestamp.",
    "source": "https://kirkmcd.princeton.edu/examples/"
  },
  {
    "id": "LAB-010",
    "discipline": "Electronics & Electrical Engineering",
    "title": "Kirchhoff current balance",
    "fields": [
      "Incoming current (mA)",
      "Outgoing branch A (mA)",
      "Outgoing branch B (mA)"
    ],
    "formula": "Iinâˆ’Iâ‚âˆ’Iâ‚‚",
    "unit": "mA",
    "target": 0,
    "tolerance": 0.2,
    "toleranceKind": "absolute",
    "baseline": [
      15,
      6,
      9
    ],
    "note": "One branch arrow in the circuit sketch is reversed.",
    "source": "https://new.vlab.co.in/electronics-and-communications/basic-electronics-lab-57"
  },
  {
    "id": "LAB-011",
    "discipline": "Electronics & Electrical Engineering",
    "title": "Kirchhoff voltage loop",
    "fields": [
      "Source voltage (V)",
      "Drop A (V)",
      "Drop B (V)"
    ],
    "formula": "Vsâˆ’Vâ‚âˆ’Vâ‚‚",
    "unit": "V",
    "target": 0,
    "tolerance": 0.1,
    "toleranceKind": "absolute",
    "baseline": [
      9,
      3,
      6
    ],
    "note": "Polarity marks on one meter display are missing.",
    "source": "https://new.vlab.co.in/electronics-and-communications/basic-electronics-lab-57"
  },
  {
    "id": "LAB-012",
    "discipline": "Electronics & Electrical Engineering",
    "title": "Wheatstone bridge resistance",
    "fields": [
      "Ratio arm A (Î©)",
      "Ratio arm B (Î©)",
      "Reference arm (Î©)"
    ],
    "formula": "Râ‚‚Râ‚ƒ/Râ‚",
    "unit": "Î©",
    "target": 220,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      200,
      110
    ],
    "note": "Arm labels in the bench photo differ from the documented bridge diagram.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-013",
    "discipline": "Electronics & Electrical Engineering",
    "title": "Non-inverting amplifier gain",
    "fields": [
      "Input voltage (V)",
      "Output voltage (V)"
    ],
    "formula": "Vout/Vin",
    "unit": "V/V",
    "target": 11,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.2,
      2.2
    ],
    "note": "Scope channel attenuation may differ between input and output.",
    "source": "https://new.vlab.co.in/electronics-and-communications/basic-electronics-lab-57"
  },
  {
    "id": "LAB-014",
    "discipline": "Electronics & Electrical Engineering",
    "title": "BJT current gain",
    "fields": [
      "Base current (ÂµA)",
      "Collector current (mA)"
    ],
    "formula": "1000Ic/Ib",
    "unit": "",
    "target": 100,
    "tolerance": 15,
    "toleranceKind": "percent",
    "baseline": [
      30,
      3
    ],
    "note": "Bias condition is missing; a saturation measurement may have been mixed into the active-region series.",
    "source": "https://new.vlab.co.in/electronics-and-communications/basic-electronics-lab-57"
  },
  {
    "id": "LAB-015",
    "discipline": "Electronics & Electrical Engineering",
    "title": "Rectifier ripple factor",
    "fields": [
      "AC ripple RMS (V)",
      "DC component (V)"
    ],
    "formula": "Vripple/Vdc",
    "unit": "",
    "target": 0.1,
    "tolerance": 15,
    "toleranceKind": "percent",
    "baseline": [
      0.5,
      5
    ],
    "note": "Scope note says peak-to-peak but the table requires RMS ripple.",
    "source": "https://new.vlab.co.in/electronics-and-communications/basic-electronics-lab-57"
  },
  {
    "id": "LAB-016",
    "discipline": "Electronics & Electrical Engineering",
    "title": "Low-pass RC cutoff frequency",
    "fields": [
      "Resistance (kÎ©)",
      "Capacitance (nF)"
    ],
    "formula": "10â¶/(2Ï€RC)",
    "unit": "Hz",
    "target": 1591.55,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      10,
      10
    ],
    "note": "Capacitor marking is ambiguous between nF and ÂµF.",
    "source": "https://kirkmcd.princeton.edu/examples/"
  },
  {
    "id": "LAB-017",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Acidâ€“base titration concentration",
    "fields": [
      "Standard concentration (mol/L)",
      "Titrant volume (mL)",
      "Sample volume (mL)"
    ],
    "formula": "Cstd Vstd/Vsample (1:1)",
    "unit": "mol/L",
    "target": 0.1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.1,
      25,
      25
    ],
    "note": "Initial and final burette readings are not distinguished; review endpoint annotation.",
    "source": "https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf"
  },
  {
    "id": "LAB-018",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Beerâ€“Lambert concentration",
    "fields": [
      "Absorbance",
      "Extinction coefficient (L/mol/cm)",
      "Path length (cm)"
    ],
    "formula": "A/(Îµl)",
    "unit": "mol/L",
    "target": 0.002,
    "tolerance": 8,
    "toleranceKind": "percent",
    "baseline": [
      0.4,
      200,
      1
    ],
    "note": "Cuvette path length and blank correction are not recorded consistently.",
    "source": "https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf"
  },
  {
    "id": "LAB-019",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Dilution mass balance",
    "fields": [
      "Stock concentration (mol/L)",
      "Aliquot (mL)",
      "Final volume (mL)"
    ],
    "formula": "Câ‚Vâ‚/Vâ‚‚",
    "unit": "mol/L",
    "target": 0.02,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.1,
      10,
      50
    ],
    "note": "Label says water added rather than final solution volume.",
    "source": "https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf"
  },
  {
    "id": "LAB-020",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Reaction rate from absorbance",
    "fields": [
      "Initial absorbance",
      "Final absorbance",
      "Elapsed time (s)"
    ],
    "formula": "(Aâ‚€âˆ’Aâ‚)/t",
    "unit": "AU/s",
    "target": 0.005,
    "tolerance": 15,
    "toleranceKind": "percent",
    "baseline": [
      0.8,
      0.5,
      60
    ],
    "note": "Instrument log indicates a delayed start; time zero may not match the first observation.",
    "source": "https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf"
  },
  {
    "id": "LAB-021",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "First-order rate constant",
    "fields": [
      "Initial concentration (mol/L)",
      "Final concentration (mol/L)",
      "Elapsed time (s)"
    ],
    "formula": "ln(Câ‚€/Ct)/t",
    "unit": "sâ»Â¹",
    "target": 0.01,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      0.1,
      0.0548812,
      60
    ],
    "note": "Notebook mixes elapsed minutes and seconds in separate rows.",
    "source": "https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf"
  },
  {
    "id": "LAB-022",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Calorimetry energy transfer",
    "fields": [
      "Water mass (g)",
      "Specific heat (J/g/K)",
      "Temperature rise (K)"
    ],
    "formula": "mcÎ”T",
    "unit": "J",
    "target": 2092,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      100,
      4.184,
      5
    ],
    "note": "Probe trace shows a transient peak before the recorded equilibrium reading.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-023",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Percent recovery of a reference sample",
    "fields": [
      "Recovered mass (g)",
      "Initial mass (g)"
    ],
    "formula": "100mrec/minitial",
    "unit": "%",
    "target": 95,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1.9,
      2
    ],
    "note": "Recovered mass may include the container or residual moisture.",
    "source": "https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf"
  },
  {
    "id": "LAB-024",
    "discipline": "Materials Science & Characterization",
    "title": "Tensile stress",
    "fields": [
      "Force (N)",
      "Cross-section area (mmÂ²)"
    ],
    "formula": "F/A",
    "unit": "MPa",
    "target": 200,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      4000,
      20
    ],
    "note": "Specimen identifier on the load trace differs from the dimensions sheet.",
    "source": "https://exp.vlab.co.in/shop/order/index?ba=UGh5c2ljYWwgU2NpZW5jZXM%3D"
  },
  {
    "id": "LAB-025",
    "discipline": "Materials Science & Characterization",
    "title": "Youngâ€™s modulus from elastic data",
    "fields": [
      "Stress (MPa)",
      "Strain (decimal)"
    ],
    "formula": "Ïƒ/(1000Îµ)",
    "unit": "GPa",
    "target": 200,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      100,
      0.0005
    ],
    "note": "Strain is listed as percent in the machine export but decimal in the worksheet.",
    "source": "https://exp.vlab.co.in/shop/order/index?ba=UGh5c2ljYWwgU2NpZW5jZXM%3D"
  },
  {
    "id": "LAB-026",
    "discipline": "Materials Science & Characterization",
    "title": "Vickers hardness review",
    "fields": [
      "Test force (kgf)",
      "Diagonal A (mm)",
      "Diagonal B (mm)"
    ],
    "formula": "1.8544F/((dâ‚+dâ‚‚)/2)Â²",
    "unit": "HV",
    "target": 200,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      10,
      0.3045,
      0.3045
    ],
    "note": "The two indent diagonals must refer to the same indentation; image labels are ambiguous.",
    "source": "https://exp.vlab.co.in/shop/order/index?ba=UGh5c2ljYWwgU2NpZW5jZXM%3D"
  },
  {
    "id": "LAB-027",
    "discipline": "Materials Science & Characterization",
    "title": "Four-probe sheet resistance",
    "fields": [
      "Voltage (mV)",
      "Current (mA)"
    ],
    "formula": "Ï€V/(ln(2) I)",
    "unit": "Î©/sq",
    "target": 45.3236,
    "tolerance": 8,
    "toleranceKind": "percent",
    "baseline": [
      100,
      10
    ],
    "note": "Geometry correction applicability is not documented; formula assumes a large thin sheet.",
    "source": "https://new.vlab.co.in/physical-sciences/solid-state-physics-virtual-lab-187"
  },
  {
    "id": "LAB-028",
    "discipline": "Materials Science & Characterization",
    "title": "Hall coefficient",
    "fields": [
      "Hall voltage (mV)",
      "Sample thickness (mm)",
      "Current (mA)",
      "Magnetic field (T)"
    ],
    "formula": "0.001 Vh t/(IB)",
    "unit": "mÂ³/C",
    "target": 0.0001,
    "tolerance": 15,
    "toleranceKind": "percent",
    "baseline": [
      0.5,
      1,
      10,
      0.5
    ],
    "note": "Field polarity and zero-offset correction are missing in the log.",
    "source": "https://new.vlab.co.in/physical-sciences/solid-state-physics-virtual-lab-187"
  },
  {
    "id": "LAB-029",
    "discipline": "Materials Science & Characterization",
    "title": "Strain gauge factor",
    "fields": [
      "Resistance change (Î©)",
      "Nominal resistance (Î©)",
      "Strain (decimal)"
    ],
    "formula": "Î”R/(RÎµ)",
    "unit": "",
    "target": 2,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      0.24,
      120,
      0.001
    ],
    "note": "Gauge orientation and temperature compensation are not documented.",
    "source": "https://www.iitr.ac.in/Departments/Physics%20Department/Academics/Teaching%20Laboratories.html"
  },
  {
    "id": "LAB-030",
    "discipline": "Materials Science & Characterization",
    "title": "Porosity from density",
    "fields": [
      "Bulk density (g/cmÂ³)",
      "Solid density (g/cmÂ³)"
    ],
    "formula": "100(1âˆ’Ïbulk/Ïsolid)",
    "unit": "%",
    "target": 20,
    "tolerance": 10,
    "toleranceKind": "percent",
    "baseline": [
      2.16,
      2.7
    ],
    "note": "Bulk volume definition and open versus closed pore assumptions are not recorded.",
    "source": "https://exp.vlab.co.in/shop/order/index?ba=UGh5c2ljYWwgU2NpZW5jZXM%3D"
  },
  ...advancedCases
];

export function evaluateCase(c: LabCase, raw: string[]): { status:'within'|'outside'|'incomplete'|'invalid'; value:number|null } {
  if(raw.length!==c.fields.length || raw.some(x=>!x.trim()))return {status:'incomplete',value:null};
  if(raw.some(x=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(x.trim())))return {status:'invalid',value:null};
  const [a,b=0,c1=0,d=0]=raw.map(Number); if(raw.some(x=>!Number.isFinite(Number(x))))return {status:'invalid',value:null};
  let value:number|null=null;
  switch(c.id){
    case 'LAB-001': if(a>0&&b>0) value=4*Math.PI**2*a/b**2; break;
    case 'LAB-002': if(a>0&&b>0) value=a/b; break;
    case 'LAB-003': if(a>0&&b>0) value=a*b/(a+b); break;
    case 'LAB-004': if(a>0&&b>0&&b<90&&Number.isInteger(c1)&&c1>0) value=1000*a*Math.sin(b*Math.PI/180)/c1; break;
    case 'LAB-005': if(a>0&&a<90&&b>0&&b<90) value=Math.sin(a*Math.PI/180)/Math.sin(b*Math.PI/180); break;
    case 'LAB-006': if(a>0&&b>0) value=a*b; break;
    case 'LAB-007': if(a>0&&b>0&&c1>0) value=1000*b/(a*c1); break;
    case 'LAB-008': if(a>0&&b>=0&&c1>b) value=a/(c1-b); break;
    case 'LAB-009': if(a>b&&b>0&&c1>0) value=-c1/Math.log(b/a); break;
    case 'LAB-010': if(a>=0&&b>=0&&c1>=0) value=a-b-c1; break;
    case 'LAB-011': if(a>=0&&b>=0&&c1>=0) value=a-b-c1; break;
    case 'LAB-012': if(a>0&&b>0&&c1>0) value=b*c1/a; break;
    case 'LAB-013': if(a!==0) value=b/a; break;
    case 'LAB-014': if(a>0&&b>0) value=1000*b/a; break;
    case 'LAB-015': if(a>=0&&b>0) value=a/b; break;
    case 'LAB-016': if(a>0&&b>0) value=1e6/(2*Math.PI*a*b); break;
    case 'LAB-017': if(a>0&&b>0&&c1>0) value=a*b/c1; break;
    case 'LAB-018': if(a>=0&&b>0&&c1>0) value=a/(b*c1); break;
    case 'LAB-019': if(a>0&&b>0&&c1>=b) value=a*b/c1; break;
    case 'LAB-020': if(a>=b&&b>=0&&c1>0) value=(a-b)/c1; break;
    case 'LAB-021': if(a>b&&b>0&&c1>0) value=Math.log(a/b)/c1; break;
    case 'LAB-022': if(a>0&&b>0&&c1>=0) value=a*b*c1; break;
    case 'LAB-023': if(a>=0&&b>0) value=100*a/b; break;
    case 'LAB-024': if(a>0&&b>0) value=a/b; break;
    case 'LAB-025': if(a>0&&b>0) value=a/(1000*b); break;
    case 'LAB-026': if(a>0&&b>0&&c1>0) value=1.8544*a/((b+c1)/2)**2; break;
    case 'LAB-027': if(a>0&&b>0) value=Math.PI*a/(Math.log(2)*b); break;
    case 'LAB-028': if(a!==0&&b>0&&c1!==0&&d!==0) value=0.001*a*b/(c1*d); break;
    case 'LAB-029': if(a!==0&&b>0&&c1!==0) value=a/(b*c1); break;
    case 'LAB-030': if(a>=0&&b>0&&a<=b) value=100*(1-a/b); break;
    default: value=calculateAdvanced(c.id,a,b,c1,d); break;
  }
  if(value===null||!Number.isFinite(value))return {status:'invalid',value:null};
  const allowed=c.toleranceKind==='absolute'?c.tolerance:Math.abs(c.target)*c.tolerance/100;
  return {status:Math.abs(value-c.target)<=allowed+1e-10?'within':'outside',value};
}
export function initialTrials(c:LabCase):string[][] {
  const first=c.baseline.map(String); const anomalous=[...first];
  // Synthetic transcription error in the first field; some cases become invalid instead of outside.
  anomalous[0]=String(c.baseline[0]*1.5);
  if(c.anomaly) return [first,c.anomaly.map(String),first.map((v,i)=>i===first.length-1?'':v)];
  const incomplete=[...first]; incomplete[incomplete.length-1]='';
  return [first,anomalous,incomplete];
}
