const val = "Apex | Systems";
console.log(String(val !== undefined && val !== null ? val : '').replace(/\|/g, '\\|').replace(/\n/g, ' '));
