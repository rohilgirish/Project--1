import type { LabCase } from './cases';
/** Original synthetic review scenarios; related curricula are not the source of measurements. */
export const advancedCases:LabCase[]=[
  {
    "id": "LAB-031",
    "discipline": "Physics & Optical Sciences",
    "title": "Michelson interferometer wavelength",
    "fields": [
      "Mirror displacement (Âµm)",
      "Fringe count"
    ],
    "formula": "2000Î”x/N",
    "unit": "nm",
    "target": 632.8,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      31.64,
      100
    ],
    "note": "Check stage displacement versus optical path difference and the fringe count.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      47.46,
      100
    ]
  },
  {
    "id": "LAB-032",
    "discipline": "Physics & Optical Sciences",
    "title": "Fabryâ€“PÃ©rot free spectral range",
    "fields": [
      "Cavity length (mm)",
      "Refractive index"
    ],
    "formula": "299.792458/(2nL)",
    "unit": "GHz",
    "target": 14.9896,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      10,
      1
    ],
    "note": "Uniform cavity; group index assumed equal to entered index. Check optical versus geometric length.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      15,
      1
    ]
  },
  {
    "id": "LAB-033",
    "discipline": "Physics & Optical Sciences",
    "title": "Spectrometer resolving power",
    "fields": [
      "Center wavelength (nm)",
      "Resolved separation (nm)"
    ],
    "formula": "Î»/Î”Î»",
    "unit": "dimensionless",
    "target": 5000,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      500,
      0.1
    ],
    "note": "Two peaks may actually be one broadened line; inspect fit residuals.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      750,
      0.1
    ]
  },
  {
    "id": "LAB-034",
    "discipline": "Physics & Optical Sciences",
    "title": "Malus law polarization residual",
    "fields": [
      "Incident intensity (arb.)",
      "Analyzer angle (deg)",
      "Measured intensity (arb.)"
    ],
    "formula": "Iâˆ’Iâ‚€cosÂ²Î¸",
    "unit": "arb.",
    "target": 0,
    "tolerance": 0.05,
    "toleranceKind": "absolute",
    "baseline": [
      100,
      60,
      25
    ],
    "note": "Check polarizer zero and dark-background subtraction.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      150,
      60,
      25
    ]
  },
  {
    "id": "LAB-035",
    "discipline": "Physics & Optical Sciences",
    "title": "Photoelectric stopping-potential slope",
    "fields": [
      "Stopping potential A (V)",
      "Stopping potential B (V)",
      "Frequency separation (THz)"
    ],
    "formula": "1000(VAâˆ’VB)/Î”f",
    "unit": "mV/THz",
    "target": 4.1357,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      2.41357,
      2,
      100
    ],
    "note": "Inspect fitted slope, contact potential and frequency ordering.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      3.620355,
      2,
      100
    ]
  },
  {
    "id": "LAB-036",
    "discipline": "Physics & Optical Sciences",
    "title": "Optical fiber numerical aperture",
    "fields": [
      "Acceptance half-angle (deg)",
      "Ambient index"
    ],
    "formula": "n sinÎ¸",
    "unit": "dimensionless",
    "target": 0.5,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      30,
      1
    ],
    "note": "Diagram may label full cone angle instead of half-angle.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      45,
      1
    ]
  },
  {
    "id": "LAB-037",
    "discipline": "Physics & Optical Sciences",
    "title": "Speed of light time-of-flight",
    "fields": [
      "Path length (m)",
      "Travel time (ns)"
    ],
    "formula": "10â¹L/t",
    "unit": "m/s",
    "target": 299792458,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      2.99792458,
      10
    ],
    "note": "Assumes corrected one-way transit; verify round-trip timing and electronic delay.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      4.49688687,
      10
    ]
  },
  {
    "id": "LAB-038",
    "discipline": "Physics & Optical Sciences",
    "title": "Laser beam divergence",
    "fields": [
      "Far radius (mm)",
      "Near radius (mm)",
      "Separation (m)"
    ],
    "formula": "(râ‚‚âˆ’râ‚)/L",
    "unit": "mrad",
    "target": 1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      3,
      1,
      2
    ],
    "note": "Small-angle estimate; distinguish radius from diameter and image scale.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      4.5,
      1,
      2
    ]
  },
  {
    "id": "LAB-039",
    "discipline": "Physics & Optical Sciences",
    "title": "Damped oscillator logarithmic decrement",
    "fields": [
      "Peak 1 amplitude (mm)",
      "Peak 2 amplitude (mm)",
      "Cycle separation"
    ],
    "formula": "ln(Aâ‚/Aâ‚‚)/N",
    "unit": "dimensionless",
    "target": 0.2,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      10,
      8.1873075,
      1
    ],
    "note": "Check peak readings relative to equilibrium and count intervening cycles.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      15,
      8.1873075,
      1
    ]
  },
  {
    "id": "LAB-040",
    "discipline": "Physics & Optical Sciences",
    "title": "Ultrasonic pulse-echo distance",
    "fields": [
      "Echo time (Âµs)",
      "Sound speed (m/s)"
    ],
    "formula": "ct/2000",
    "unit": "mm",
    "target": 50,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      200,
      500
    ],
    "note": "Synthetic acoustic medium; identify correct echo and round-trip factor.",
    "source": "https://physicslabs.colorado.edu/courses/phys-4430/",
    "anomaly": [
      300,
      500
    ]
  },
  {
    "id": "LAB-041",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Reynolds number in pipe flow",
    "fields": [
      "Density (kg/mÂ³)",
      "Velocity (m/s)",
      "Diameter (m)",
      "Viscosity (PaÂ·s)"
    ],
    "formula": "ÏvD/Î¼",
    "unit": "dimensionless",
    "target": 2000,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1000,
      0.1,
      0.02,
      0.001
    ],
    "note": "Check temperature-dependent viscosity and internal pipe diameter.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      1500,
      0.1,
      0.02,
      0.001
    ]
  },
  {
    "id": "LAB-042",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Darcy friction factor",
    "fields": [
      "Pressure drop (Pa)",
      "Diameter (m)",
      "Density (kg/mÂ³)",
      "Velocity (m/s)"
    ],
    "formula": "2Î”pD/(ÏvÂ²L), L=1 m",
    "unit": "dimensionless",
    "target": 0.04,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1000,
      0.02,
      1000,
      1
    ],
    "note": "Pressure taps assumed 1 m apart; inspect elevation and minor losses.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      1500,
      0.02,
      1000,
      1
    ]
  },
  {
    "id": "LAB-043",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Venturi flow coefficient",
    "fields": [
      "Measured flow (L/s)",
      "Ideal flow (L/s)"
    ],
    "formula": "Qactual/Qideal",
    "unit": "dimensionless",
    "target": 0.8,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.8,
      1
    ],
    "note": "Match pressure differential, geometry and sensor timestamps.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      1.2000000000000002,
      1
    ]
  },
  {
    "id": "LAB-044",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Pump hydraulic efficiency",
    "fields": [
      "Flow (L/s)",
      "Head (m)",
      "Shaft input (W)"
    ],
    "formula": "100ÏgQH/P, water Ï=1000",
    "unit": "%",
    "target": 49.05,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      5,
      10,
      1000
    ],
    "note": "Distinguish shaft input from electrical input and verify flow units.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      7.5,
      10,
      1000
    ]
  },
  {
    "id": "LAB-045",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Heat exchanger energy imbalance",
    "fields": [
      "Hot mass flow (kg/s)",
      "Hot Î”T (K)",
      "Cold mass flow (kg/s)",
      "Cold Î”T (K)"
    ],
    "formula": "4184(mhÎ”Thâˆ’mcÎ”Tc)",
    "unit": "W",
    "target": 0,
    "tolerance": 0.05,
    "toleranceKind": "absolute",
    "baseline": [
      0.1,
      10,
      0.2,
      5
    ],
    "note": "Water on both sides at steady state; match channel labels and heat-loss assumptions.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      0.15000000000000002,
      10,
      0.2,
      5
    ]
  },
  {
    "id": "LAB-046",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Conduction thermal conductivity",
    "fields": [
      "Heat rate (W)",
      "Thickness (m)",
      "Area (mÂ²)",
      "Temperature drop (K)"
    ],
    "formula": "QL/(AÎ”T)",
    "unit": "W/(m K)",
    "target": 0.5,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      10,
      0.05,
      0.1,
      10
    ],
    "note": "One-dimensional steady conduction; check heater loss and contact resistance.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      15,
      0.05,
      0.1,
      10
    ]
  },
  {
    "id": "LAB-047",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Convection heat-transfer coefficient",
    "fields": [
      "Heat rate (W)",
      "Area (mÂ²)",
      "Surfaceâ€“fluid Î”T (K)"
    ],
    "formula": "Q/(AÎ”T)",
    "unit": "W/(mÂ² K)",
    "target": 25,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      50,
      0.1,
      20
    ],
    "note": "Verify bulk-fluid temperature and radiation correction.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      75,
      0.1,
      20
    ]
  },
  {
    "id": "LAB-048",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Torsion shear modulus",
    "fields": [
      "Torque (NÂ·m)",
      "Gauge length (m)",
      "Polar moment (mmâ´)",
      "Twist (rad)"
    ],
    "formula": "1000TL/(JÎ¸)",
    "unit": "GPa",
    "target": 80,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      8,
      0.2,
      1000,
      0.02
    ],
    "note": "Inspect radians versus degrees and polar versus planar area moment.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      12,
      0.2,
      1000,
      0.02
    ]
  },
  {
    "id": "LAB-049",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Cantilever elastic stiffness",
    "fields": [
      "Applied force (N)",
      "Tip deflection (mm)"
    ],
    "formula": "1000F/Î´",
    "unit": "N/m",
    "target": 20000,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      5
    ],
    "note": "Check fixture compliance, load location and zero offset.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      150,
      5
    ]
  },
  {
    "id": "LAB-050",
    "discipline": "Mechanical & Thermal Engineering",
    "title": "Rotational shaft power",
    "fields": [
      "Torque (NÂ·m)",
      "Speed (rpm)"
    ],
    "formula": "2Ï€TN/60",
    "unit": "W",
    "target": 314.159,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      3,
      1000
    ],
    "note": "Torque and speed must come from the same steady-state interval.",
    "source": "https://new.vlab.co.in/mechanical-engineering",
    "anomaly": [
      4.5,
      1000
    ]
  },
  {
    "id": "LAB-051",
    "discipline": "Signal Processing & Control Systems",
    "title": "ADC quantization resolution",
    "fields": [
      "Full-scale span (V)",
      "Resolution (bits)"
    ],
    "formula": "1000VFS/2á´º",
    "unit": "mV",
    "target": 1.220703,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      5,
      12
    ],
    "note": "Ideal code-width convention; confirm bipolar span versus positive rail.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      7.5,
      12
    ]
  },
  {
    "id": "LAB-052",
    "discipline": "Signal Processing & Control Systems",
    "title": "Sampling Nyquist margin",
    "fields": [
      "Sample rate (Hz)",
      "Highest signal frequency (Hz)"
    ],
    "formula": "fsâˆ’2fmax",
    "unit": "Hz",
    "target": 200,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1000,
      400
    ],
    "note": "Check anti-alias filtering and actual sample interval.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      1500,
      400
    ]
  },
  {
    "id": "LAB-053",
    "discipline": "Signal Processing & Control Systems",
    "title": "FFT frequency-bin spacing",
    "fields": [
      "Sample rate (Hz)",
      "FFT length"
    ],
    "formula": "fs/N",
    "unit": "Hz",
    "target": 10,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      10240,
      1024
    ],
    "note": "Bin spacing is not true resolving power; check zero-padding and window.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      15360,
      1024
    ]
  },
  {
    "id": "LAB-054",
    "discipline": "Signal Processing & Control Systems",
    "title": "Signal-to-noise ratio",
    "fields": [
      "Signal RMS (V)",
      "Noise RMS (V)"
    ],
    "formula": "20logâ‚â‚€(Vs/Vn)",
    "unit": "dB",
    "target": 20,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1,
      0.1
    ],
    "note": "Same impedance and bandwidth; distinguish RMS and peak noise.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      1.5,
      0.1
    ]
  },
  {
    "id": "LAB-055",
    "discipline": "Signal Processing & Control Systems",
    "title": "Digital filter attenuation",
    "fields": [
      "Input RMS (V)",
      "Output RMS (V)"
    ],
    "formula": "20logâ‚â‚€(Vin/Vout)",
    "unit": "dB",
    "target": 20,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1,
      0.1
    ],
    "note": "Check matching frequency, channel gain and amplitude conventions.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      1.5,
      0.1
    ]
  },
  {
    "id": "LAB-056",
    "discipline": "Signal Processing & Control Systems",
    "title": "Second-order step overshoot",
    "fields": [
      "Peak response",
      "Final response",
      "Initial response"
    ],
    "formula": "100(peakâˆ’final)/(finalâˆ’initial)",
    "unit": "%",
    "target": 20,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1.2,
      1,
      0
    ],
    "note": "Normalize to step change rather than absolute final value.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      1.7999999999999998,
      1,
      0
    ]
  },
  {
    "id": "LAB-057",
    "discipline": "Signal Processing & Control Systems",
    "title": "First-order step time constant",
    "fields": [
      "Time to reading (s)",
      "Response fraction"
    ],
    "formula": "âˆ’t/ln(1âˆ’fraction)",
    "unit": "s",
    "target": 2,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      2,
      0.63212056
    ],
    "note": "Assumes first-order response without dead time; inspect trigger.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      3,
      0.63212056
    ]
  },
  {
    "id": "LAB-058",
    "discipline": "Signal Processing & Control Systems",
    "title": "Closed-loop steady-state error",
    "fields": [
      "Commanded position (mm)",
      "Settled position (mm)"
    ],
    "formula": "100(commandâˆ’settled)/command",
    "unit": "%",
    "target": 2,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      98
    ],
    "note": "Verify settling interval and encoder zero; signed error.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      150,
      98
    ]
  },
  {
    "id": "LAB-059",
    "discipline": "Signal Processing & Control Systems",
    "title": "Phase delay from trace",
    "fields": [
      "Time delay (ms)",
      "Frequency (Hz)"
    ],
    "formula": "0.36Î”tf",
    "unit": "deg",
    "target": 36,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1,
      100
    ],
    "note": "Single-cycle convention; compare matching waveform cycles.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      1.5,
      100
    ]
  },
  {
    "id": "LAB-060",
    "discipline": "Signal Processing & Control Systems",
    "title": "Instrumentation common-mode rejection",
    "fields": [
      "Differential gain",
      "Common-mode gain"
    ],
    "formula": "20logâ‚â‚€(Ad/Acm)",
    "unit": "dB",
    "target": 60,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      0.1
    ],
    "note": "Common-mode trace may be below noise floor; check gain and frequency.",
    "source": "https://new.vlab.co.in/electronics-and-communications/digital-signal-processing-virtual-laboratory-134",
    "anomaly": [
      150,
      0.1
    ]
  },
  {
    "id": "LAB-061",
    "discipline": "Environmental Engineering",
    "title": "Turbidity calibration",
    "fields": [
      "Observed response (V)",
      "Calibration slope (V/NTU)",
      "Intercept (V)"
    ],
    "formula": "(Vâˆ’b)/m",
    "unit": "NTU",
    "target": 10,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.6,
      0.05,
      0.1
    ],
    "note": "Check blank, range and whether sample had settled.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      0.8999999999999999,
      0.05,
      0.1
    ]
  },
  {
    "id": "LAB-062",
    "discipline": "Environmental Engineering",
    "title": "Total suspended solids mass balance",
    "fields": [
      "Loaded filter mass (mg)",
      "Blank filter mass (mg)",
      "Sample volume (mL)"
    ],
    "formula": "1000(mâ‚‚âˆ’mâ‚)/V",
    "unit": "mg/L",
    "target": 40,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      105,
      101,
      100
    ],
    "note": "Verify filter identity and drying endpoint.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      157.5,
      101,
      100
    ]
  },
  {
    "id": "LAB-063",
    "discipline": "Environmental Engineering",
    "title": "Dissolved oxygen depletion",
    "fields": [
      "Initial DO (mg/L)",
      "Final DO (mg/L)",
      "Sample fraction"
    ],
    "formula": "(DOâ‚€âˆ’DOt)/fraction",
    "unit": "mg/L",
    "target": 20,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      8,
      4,
      0.2
    ],
    "note": "Simplified unseeded scenario; verify blank and incubation records.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      12,
      4,
      0.2
    ]
  },
  {
    "id": "LAB-064",
    "discipline": "Environmental Engineering",
    "title": "Water conductivity temperature correction",
    "fields": [
      "Measured conductivity (ÂµS/cm)",
      "Temperature (Â°C)",
      "Coefficient (/Â°C)"
    ],
    "formula": "Îº/[1+Î±(Tâˆ’25)]",
    "unit": "ÂµS/cm",
    "target": 500,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      550,
      30,
      0.02
    ],
    "note": "Linear near 25Â°C; check if instrument already compensates.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      825,
      30,
      0.02
    ]
  },
  {
    "id": "LAB-065",
    "discipline": "Environmental Engineering",
    "title": "pH electrode calibration slope",
    "fields": [
      "Potential A (mV)",
      "Potential B (mV)",
      "pH A",
      "pH B"
    ],
    "formula": "(EAâˆ’EB)/(pHAâˆ’pHB)",
    "unit": "mV/pH",
    "target": -59.16,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      177.48,
      0,
      4,
      7
    ],
    "note": "Match buffer labels and temperature to calibration trace.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      266.21999999999997,
      0,
      4,
      7
    ]
  },
  {
    "id": "LAB-066",
    "discipline": "Environmental Engineering",
    "title": "Tracer recovery mass balance",
    "fields": [
      "Recovered mass (mg)",
      "Reference mass (mg)"
    ],
    "formula": "100mrec/mref",
    "unit": "%",
    "target": 80,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      80,
      100
    ],
    "note": "Check background subtraction and integration interval.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      20,
      100
    ]
  },
  {
    "id": "LAB-067",
    "discipline": "Environmental Engineering",
    "title": "Water-treatment removal efficiency",
    "fields": [
      "Influent concentration (mg/L)",
      "Effluent concentration (mg/L)"
    ],
    "formula": "100(Cinâˆ’Cout)/Cin",
    "unit": "%",
    "target": 75,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      40,
      10
    ],
    "note": "Match sampling windows and analyte units; no water-safety conclusion.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      60,
      10
    ]
  },
  {
    "id": "LAB-068",
    "discipline": "Environmental Engineering",
    "title": "Settling velocity",
    "fields": [
      "Settling distance (cm)",
      "Elapsed time (s)"
    ],
    "formula": "10L/t",
    "unit": "mm/s",
    "target": 2,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      12,
      60
    ],
    "note": "Inspect timing start, interface and image scale.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      18,
      60
    ]
  },
  {
    "id": "LAB-069",
    "discipline": "Environmental Engineering",
    "title": "Air particulate filter mass concentration",
    "fields": [
      "Loaded mass (mg)",
      "Blank mass (mg)",
      "Air volume (mÂ³)"
    ],
    "formula": "1000(mâ‚‚âˆ’mâ‚)/V",
    "unit": "Âµg/mÂ³",
    "target": 25,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      102.5,
      100,
      100
    ],
    "note": "Confirm sampling interval and temperature/pressure convention.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      153.75,
      100,
      100
    ]
  },
  {
    "id": "LAB-070",
    "discipline": "Environmental Engineering",
    "title": "Rain gauge catch-volume consistency",
    "fields": [
      "Collected volume (mL)",
      "Collector area (cmÂ²)"
    ],
    "formula": "10V/A",
    "unit": "mm",
    "target": 12,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      240,
      200
    ],
    "note": "Verify diameter-to-area conversion and accumulation interval.",
    "source": "https://www.amrita.edu/course/experimental-learning-environmental-engineering/",
    "anomaly": [
      360,
      200
    ]
  },
  {
    "id": "LAB-071",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Chromatography retention factor",
    "fields": [
      "Analyte travel (cm)",
      "Solvent front (cm)"
    ],
    "formula": "dspot/dfront",
    "unit": "dimensionless",
    "target": 0.6,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      3,
      5
    ],
    "note": "Verify origin line, solvent front and spot identity on chromatogram.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      4.5,
      5
    ]
  },
  {
    "id": "LAB-072",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Chromatographic peak resolution",
    "fields": [
      "Retention A (min)",
      "Retention B (min)",
      "Baseline width A (min)",
      "Baseline width B (min)"
    ],
    "formula": "2(tBâˆ’tA)/(wA+wB)",
    "unit": "dimensionless",
    "target": 1.5,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      4,
      5.5,
      1,
      1
    ],
    "note": "Use baseline widths rather than half-height widths; confirm peak labels.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      1,
      5.5,
      1,
      1
    ]
  },
  {
    "id": "LAB-073",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Standard-addition concentration estimate",
    "fields": [
      "Unspiked signal",
      "Spiked signal",
      "Added concentration (mg/L)"
    ],
    "formula": "Sâ‚€Cadd/(Sspâˆ’Sâ‚€)",
    "unit": "mg/L",
    "target": 10,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.2,
      0.4,
      10
    ],
    "note": "Equal final volumes and linear blank-corrected response assumed.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      0.30000000000000004,
      0.4,
      10
    ]
  },
  {
    "id": "LAB-074",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Calibration curve back-calculation",
    "fields": [
      "Signal",
      "Slope (signal per mg/L)",
      "Intercept"
    ],
    "formula": "(yâˆ’b)/m",
    "unit": "mg/L",
    "target": 20,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.5,
      0.02,
      0.1
    ],
    "note": "Inspect calibration range, units and standard identity.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      0.75,
      0.02,
      0.1
    ]
  },
  {
    "id": "LAB-075",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Spectral transmittance absorbance",
    "fields": [
      "Incident intensity",
      "Transmitted intensity"
    ],
    "formula": "logâ‚â‚€(Iâ‚€/I)",
    "unit": "AU",
    "target": 0.30103,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      50
    ],
    "note": "Inspect blank and sample spectra for saturation or stray light.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      150,
      50
    ]
  },
  {
    "id": "LAB-076",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Arrhenius activation energy estimate",
    "fields": [
      "ln(kâ‚‚/kâ‚)",
      "Temperature 1 (K)",
      "Temperature 2 (K)"
    ],
    "formula": "0.008314 ln(kâ‚‚/kâ‚)/(1/Tâ‚âˆ’1/Tâ‚‚)",
    "unit": "kJ/mol",
    "target": 49.884,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      1.25,
      300,
      320
    ],
    "note": "Same mechanism assumed; verify natural log, kelvin and fit labels.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      1.875,
      300,
      320
    ]
  },
  {
    "id": "LAB-077",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Partition coefficient data review",
    "fields": [
      "Phase A concentration (mg/L)",
      "Phase B concentration (mg/L)"
    ],
    "formula": "CA/CB",
    "unit": "dimensionless",
    "target": 4,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      20,
      5
    ],
    "note": "Confirm phase labels and equilibrium; ratio is not total mass ratio.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      30,
      5
    ]
  },
  {
    "id": "LAB-078",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Analytical spike recovery",
    "fields": [
      "Spiked result (mg/L)",
      "Original result (mg/L)",
      "Added spike (mg/L)"
    ],
    "formula": "100(Cspâˆ’Câ‚€)/Cadd",
    "unit": "%",
    "target": 95,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      19.5,
      10,
      10
    ],
    "note": "Check final-volume correction and original concentration.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      29.25,
      10,
      10
    ]
  },
  {
    "id": "LAB-079",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Conductometric cell constant",
    "fields": [
      "Reference conductivity (mS/cm)",
      "Measured conductance (mS)"
    ],
    "formula": "Îº/G",
    "unit": "cmâ»Â¹",
    "target": 1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      12,
      12
    ],
    "note": "Match reference temperature and conductance range.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      18,
      12
    ]
  },
  {
    "id": "LAB-080",
    "discipline": "Chemistry & Analytical Sciences",
    "title": "Buffer capacity data review",
    "fields": [
      "Added amount (mmol)",
      "Sample volume (mL)",
      "Absolute pH change"
    ],
    "formula": "n/(VÎ”pH)",
    "unit": "mol/(LÂ·pH)",
    "target": 0.05,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.5,
      50,
      0.2
    ],
    "note": "Small-interval estimate; verify matched readings rather than nominal labels.",
    "source": "https://vlab.amrita.edu/index.php?sub=3",
    "anomaly": [
      0.75,
      50,
      0.2
    ]
  },
  {
    "id": "LAB-081",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Simulated ECG Râ€“R timing",
    "fields": [
      "Râ€“R interval (ms)",
      "Simulator reference rate (bpm)"
    ],
    "formula": "60000/RRâˆ’reference",
    "unit": "bpm",
    "target": 0,
    "tolerance": 0.05,
    "toleranceKind": "absolute",
    "baseline": [
      800,
      75
    ],
    "note": "Synthetic signal only; check peak markers, sampling rate and artifacts.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      1200,
      75
    ]
  },
  {
    "id": "LAB-082",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Simulated ECG electrode gain",
    "fields": [
      "Output amplitude (mV)",
      "Input simulator amplitude (mV)"
    ],
    "formula": "Vout/Vin",
    "unit": "V/V",
    "target": 100,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      1
    ],
    "note": "Verify electrode configuration, gain and amplitude convention; no patient data.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      150,
      1
    ]
  },
  {
    "id": "LAB-083",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Simulated EMG noise ratio",
    "fields": [
      "Signal RMS (ÂµV)",
      "Baseline RMS (ÂµV)"
    ],
    "formula": "20logâ‚â‚€(S/N)",
    "unit": "dB",
    "target": 20,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      100,
      10
    ],
    "note": "Synthetic waveform; compare bandwidth, baseline and filtering.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      150,
      10
    ]
  },
  {
    "id": "LAB-084",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Simulated PPG pulse interval",
    "fields": [
      "Peak separation (samples)",
      "Sampling frequency (Hz)"
    ],
    "formula": "1000N/fs",
    "unit": "ms",
    "target": 800,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      80,
      100
    ],
    "note": "Simulator trace only; motion artifact can shift peak markers.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      120,
      100
    ]
  },
  {
    "id": "LAB-085",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Microscopy scale calibration",
    "fields": [
      "Reference object length (Âµm)",
      "Image length (pixels)"
    ],
    "formula": "L/pixels",
    "unit": "Âµm/pixel",
    "target": 0.5,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      50,
      100
    ],
    "note": "Calibration and image must share magnification and resize settings.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      75,
      100
    ]
  },
  {
    "id": "LAB-086",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Microscopy particle area estimate",
    "fields": [
      "Segmented pixels",
      "Scale (Âµm/pixel)"
    ],
    "formula": "NsÂ²",
    "unit": "ÂµmÂ²",
    "target": 100,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      400,
      0.5
    ],
    "note": "Synthetic particles; inspect merged objects and cropped borders.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      600,
      0.5
    ]
  },
  {
    "id": "LAB-087",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Enzyme kinetics model residual",
    "fields": [
      "Substrate concentration (mM)",
      "Vmax (arb./s)",
      "Km (mM)",
      "Recorded rate (arb./s)"
    ],
    "formula": "vâˆ’Vmax[S]/(Km+[S])",
    "unit": "arb./s",
    "target": 0,
    "tolerance": 0.05,
    "toleranceKind": "absolute",
    "baseline": [
      2,
      10,
      3,
      4
    ],
    "note": "Synthetic Michaelisâ€“Menten dataset; check initial-rate and model conditions.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      3,
      10,
      3,
      4
    ]
  },
  {
    "id": "LAB-088",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Protein assay dilution correction",
    "fields": [
      "Assay result (mg/mL)",
      "Dilution factor"
    ],
    "formula": "CmeasÃ—D",
    "unit": "mg/mL",
    "target": 2,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.2,
      10
    ],
    "note": "Inspect calibration range, blank and dilution log; teaching data only.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      0.30000000000000004,
      10
    ]
  },
  {
    "id": "LAB-089",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Simulated pressure sensor sensitivity",
    "fields": [
      "Output change (mV)",
      "Reference pressure change (kPa)"
    ],
    "formula": "Î”V/Î”P",
    "unit": "mV/kPa",
    "target": 5,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      50,
      10
    ],
    "note": "Bench simulator; verify zero and differential versus absolute pressure.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      75,
      10
    ]
  },
  {
    "id": "LAB-090",
    "discipline": "Biomedical Engineering & Instrumentation",
    "title": "Synthetic image segmentation overlap",
    "fields": [
      "Intersection pixels",
      "Predicted area (pixels)",
      "Reference area (pixels)"
    ],
    "formula": "2I/(A+B)",
    "unit": "Dice",
    "target": 0.8,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      80,
      100,
      100
    ],
    "note": "Nonclinical image masks; verify registration, class and threshold.",
    "source": "https://vlab.amrita.edu/?brch=78&sub=3",
    "anomaly": [
      20,
      100,
      100
    ]
  },
  {
    "id": "LAB-091",
    "discipline": "Metrology & Quality Assurance",
    "title": "Calibration bias",
    "fields": [
      "Mean indicated value (mm)",
      "Reference standard (mm)"
    ],
    "formula": "meanâˆ’reference",
    "unit": "mm",
    "target": 0,
    "tolerance": 0.05,
    "toleranceKind": "absolute",
    "baseline": [
      10,
      10
    ],
    "note": "Check reference certificate and environmental conditions; separate bias and uncertainty.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      15,
      10
    ]
  },
  {
    "id": "LAB-092",
    "discipline": "Metrology & Quality Assurance",
    "title": "Two-point calibration sensitivity",
    "fields": [
      "Indicated high (V)",
      "Indicated low (V)",
      "Reference high (kPa)",
      "Reference low (kPa)"
    ],
    "formula": "(Vhâˆ’Vl)/(Phâˆ’Pl)",
    "unit": "V/kPa",
    "target": 0.04,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      4.5,
      0.5,
      100,
      0
    ],
    "note": "Review endpoints and intercept; this is only a two-point slope.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      6.75,
      0.5,
      100,
      0
    ]
  },
  {
    "id": "LAB-093",
    "discipline": "Metrology & Quality Assurance",
    "title": "Sensor hysteresis",
    "fields": [
      "Ascending reading",
      "Descending reading",
      "Full-scale span"
    ],
    "formula": "100abs(upâˆ’down)/span",
    "unit": "% FS",
    "target": 1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      5.1,
      5,
      10
    ],
    "note": "Compare same setpoint and stabilized readings; verify full-scale span.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      7.6499999999999995,
      5,
      10
    ]
  },
  {
    "id": "LAB-094",
    "discipline": "Metrology & Quality Assurance",
    "title": "Repeatability standard deviation",
    "fields": [
      "Reading A (mm)",
      "Reading B (mm)",
      "Reading C (mm)"
    ],
    "formula": "âˆš(Î£(xâˆ’mean)Â²/2)",
    "unit": "mm",
    "target": 0.1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      10.1,
      10,
      9.9
    ],
    "note": "Three synthetic repeats; not inter-lab reproducibility.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      15.149999999999999,
      10,
      9.9
    ]
  },
  {
    "id": "LAB-095",
    "discipline": "Metrology & Quality Assurance",
    "title": "Combined standard uncertainty",
    "fields": [
      "Independent component A (mm)",
      "Independent component B (mm)",
      "Independent component C (mm)"
    ],
    "formula": "âˆš(uAÂ²+uBÂ²+uCÂ²)",
    "unit": "mm",
    "target": 0.05,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.03,
      0.04,
      0
    ],
    "note": "Assumes independent components; check correlations and coverage factors.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      0.045,
      0.04,
      0
    ]
  },
  {
    "id": "LAB-096",
    "discipline": "Metrology & Quality Assurance",
    "title": "Expanded uncertainty check",
    "fields": [
      "Standard uncertainty (mm)",
      "Coverage factor"
    ],
    "formula": "k uc",
    "unit": "mm",
    "target": 0.1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      0.05,
      2
    ],
    "note": "Coverage factor assumptions required; k=2 is not universally exactly 95%.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      0.07500000000000001,
      2
    ]
  },
  {
    "id": "LAB-097",
    "discipline": "Metrology & Quality Assurance",
    "title": "Gauge linearity residual",
    "fields": [
      "Indicated reading (mm)",
      "Reference reading (mm)",
      "Fitted bias (mm)"
    ],
    "formula": "indicatedâˆ’referenceâˆ’bias",
    "unit": "mm",
    "target": 0,
    "tolerance": 0.05,
    "toleranceKind": "absolute",
    "baseline": [
      25.02,
      25,
      0.02
    ],
    "note": "Verify calibration level and model revision; do not subtract offset twice.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      37.53,
      25,
      0.02
    ]
  },
  {
    "id": "LAB-098",
    "discipline": "Metrology & Quality Assurance",
    "title": "Relative measurement error",
    "fields": [
      "Measured value (g)",
      "Reference value (g)"
    ],
    "formula": "100(measuredâˆ’reference)/reference",
    "unit": "%",
    "target": 1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      101,
      100
    ],
    "note": "Signed error; check traceability and tare.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      151.5,
      100
    ]
  },
  {
    "id": "LAB-099",
    "discipline": "Metrology & Quality Assurance",
    "title": "Control chart standardized deviation",
    "fields": [
      "Check-standard reading",
      "Historical mean",
      "Historical standard deviation"
    ],
    "formula": "(xâˆ’mean)/s",
    "unit": "dimensionless",
    "target": 1,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      101,
      100,
      1
    ],
    "note": "Baseline must be independent of the current point.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      151.5,
      100,
      1
    ]
  },
  {
    "id": "LAB-100",
    "discipline": "Metrology & Quality Assurance",
    "title": "Two-instrument normalized error",
    "fields": [
      "Instrument A (mm)",
      "Instrument B (mm)",
      "Expanded uncertainty A (mm)",
      "Expanded uncertainty B (mm)"
    ],
    "formula": "(Aâˆ’B)/âˆš(UAÂ²+UBÂ²)",
    "unit": "dimensionless",
    "target": 0.6,
    "tolerance": 5,
    "toleranceKind": "percent",
    "baseline": [
      10.03,
      10,
      0.03,
      0.04
    ],
    "note": "Assumes independent compatible uncertainties; check shared reference correlation.",
    "source": "https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm",
    "anomaly": [
      15.044999999999998,
      10,
      0.03,
      0.04
    ]
  }
];
export function calculateAdvanced(id:string,a:number,b:number,c:number,d:number):number|null {
 switch(id){
 case 'LAB-031': return (a>0&&b>0&&Number.isInteger(b))?(2000*a/b):null;
 case 'LAB-032': return (a>0&&b>=1)?(299.792458/(2*a*b)):null;
 case 'LAB-033': return (a>0&&b>0)?(a/b):null;
 case 'LAB-034': return (a>0&&b>=0&&b<=180&&c>=0)?(c-a*Math.cos(b*Math.PI/180)**2):null;
 case 'LAB-035': return (a>b&&b>=0&&c>0)?(1000*(a-b)/c):null;
 case 'LAB-036': return (a>0&&a<90&&b>=1)?(b*Math.sin(a*Math.PI/180)):null;
 case 'LAB-037': return (a>0&&b>0)?(1e9*a/b):null;
 case 'LAB-038': return (a>b&&b>=0&&c>0)?((a-b)/c):null;
 case 'LAB-039': return (a>b&&b>0&&Number.isInteger(c)&&c>0)?(Math.log(a/b)/c):null;
 case 'LAB-040': return (a>0&&b>0)?(a*b/2000):null;
 case 'LAB-041': return (a>0&&b>0&&c>0&&d>0)?(a*b*c/d):null;
 case 'LAB-042': return (a>0&&b>0&&c>0&&d>0)?(2*a*b/(c*d*d)):null;
 case 'LAB-043': return (a>=0&&b>0)?(a/b):null;
 case 'LAB-044': return (a>=0&&b>=0&&c>0&&9.81*a*b<=c)?(100*9.81*a*b/c):null;
 case 'LAB-045': return (a>=0&&b>=0&&c>=0&&d>=0)?(4184*(a*b-c*d)):null;
 case 'LAB-046': return (a>0&&b>0&&c>0&&d>0)?(a*b/(c*d)):null;
 case 'LAB-047': return (a>0&&b>0&&c>0)?(a/(b*c)):null;
 case 'LAB-048': return (a>0&&b>0&&c>0&&d>0)?(1000*a*b/(c*d)):null;
 case 'LAB-049': return (a>0&&b>0)?(1000*a/b):null;
 case 'LAB-050': return (a>=0&&b>=0)?(2*Math.PI*a*b/60):null;
 case 'LAB-051': return (a>0&&Number.isInteger(b)&&b>=1&&b<=32)?(1000*a/2**b):null;
 case 'LAB-052': return (a>0&&b>=0)?(a-2*b):null;
 case 'LAB-053': return (a>0&&Number.isInteger(b)&&b>0)?(a/b):null;
 case 'LAB-054': return (a>0&&b>0)?(20*Math.log10(a/b)):null;
 case 'LAB-055': return (a>0&&b>0)?(20*Math.log10(a/b)):null;
 case 'LAB-056': return (a>=b&&b>c)?(100*(a-b)/(b-c)):null;
 case 'LAB-057': return (a>0&&b>0&&b<1)?(-a/Math.log(1-b)):null;
 case 'LAB-058': return (a>0&&b>=0)?(100*(a-b)/a):null;
 case 'LAB-059': return (a>=0&&b>0&&a*b<=1000)?(0.36*a*b):null;
 case 'LAB-060': return (a>0&&b>0)?(20*Math.log10(a/b)):null;
 case 'LAB-061': return (a>=c&&b>0)?((a-c)/b):null;
 case 'LAB-062': return (a>=b&&b>=0&&c>0)?(1000*(a-b)/c):null;
 case 'LAB-063': return (a>=b&&b>=0&&c>0&&c<=1)?((a-b)/c):null;
 case 'LAB-064': return (a>=0&&c>=0&&1+c*(b-25)>0)?(a/(1+c*(b-25))):null;
 case 'LAB-065': return (c>=0&&c<=14&&d>=0&&d<=14&&c!==d)?((a-b)/(c-d)):null;
 case 'LAB-066': return (a>=0&&b>0&&a<=b)?(100*a/b):null;
 case 'LAB-067': return (a>0&&b>=0&&b<=a)?(100*(a-b)/a):null;
 case 'LAB-068': return (a>0&&b>0)?(10*a/b):null;
 case 'LAB-069': return (a>=b&&b>=0&&c>0)?(1000*(a-b)/c):null;
 case 'LAB-070': return (a>=0&&b>0)?(10*a/b):null;
 case 'LAB-071': return (a>=0&&b>0&&a<=b)?(a/b):null;
 case 'LAB-072': return (b>a&&a>=0&&c>0&&d>0)?(2*(b-a)/(c+d)):null;
 case 'LAB-073': return (a>0&&b>a&&c>0)?(a*c/(b-a)):null;
 case 'LAB-074': return (a>=c&&b>0)?((a-c)/b):null;
 case 'LAB-075': return (a>0&&b>0&&a>=b)?(Math.log10(a/b)):null;
 case 'LAB-076': return (a>0&&b>0&&c>b)?(0.008314*a/(1/b-1/c)):null;
 case 'LAB-077': return (a>=0&&b>0)?(a/b):null;
 case 'LAB-078': return (a>=b&&b>=0&&c>0)?(100*(a-b)/c):null;
 case 'LAB-079': return (a>0&&b>0)?(a/b):null;
 case 'LAB-080': return (a>0&&b>0&&c>0)?(a/(b*c)):null;
 case 'LAB-081': return (a>0&&b>0)?(60000/a-b):null;
 case 'LAB-082': return (a>0&&b>0)?(a/b):null;
 case 'LAB-083': return (a>0&&b>0)?(20*Math.log10(a/b)):null;
 case 'LAB-084': return (a>0&&b>0&&Number.isInteger(a))?(1000*a/b):null;
 case 'LAB-085': return (a>0&&b>0)?(a/b):null;
 case 'LAB-086': return (a>=0&&Number.isInteger(a)&&b>0)?(a*b*b):null;
 case 'LAB-087': return (a>=0&&b>0&&c>0&&d>=0)?(d-b*a/(c+a)):null;
 case 'LAB-088': return (a>=0&&b>=1)?(a*b):null;
 case 'LAB-089': return (a>0&&b>0)?(a/b):null;
 case 'LAB-090': return (a>=0&&b>0&&c>0&&a<=Math.min(b,c))?(2*a/(b+c)):null;
 case 'LAB-091': return (a>0&&b>0)?(a-b):null;
 case 'LAB-092': return (a>b&&c>d)?((a-b)/(c-d)):null;
 case 'LAB-093': return (c>0)?(100*Math.abs(a-b)/c):null;
 case 'LAB-094': return (a>0&&b>0&&c>0)?(Math.sqrt(((a-b)**2+(a-c)**2+(b-c)**2)/6)):null;
 case 'LAB-095': return (a>=0&&b>=0&&c>=0)?(Math.hypot(a,b,c)):null;
 case 'LAB-096': return (a>=0&&b>0)?(a*b):null;
 case 'LAB-097': return (a>0&&b>0)?(a-b-c):null;
 case 'LAB-098': return (b>0)?(100*(a-b)/b):null;
 case 'LAB-099': return (c>0)?((a-b)/c):null;
 case 'LAB-100': return (c>=0&&d>=0&&Math.hypot(c,d)>0)?((a-b)/Math.hypot(c,d)):null;
 default:return null;
 }
}
