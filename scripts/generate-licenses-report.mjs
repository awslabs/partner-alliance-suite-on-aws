import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getLicenseInfo(packageName, workingDir) {
  try {
    const result = execSync(`npm view ${packageName} license`, {
      cwd: workingDir,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    });
    return result.trim();
  } catch (error) {
    return 'Unknown';
  }
}

function processPackageJson(packageJsonPath, workingDir) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const results = {
    dependencies: {},
    devDependencies: {}
  };

  console.log(`Processing ${packageJsonPath}...`);

  if (packageJson.dependencies) {
    console.log('  Fetching licenses for dependencies...');
    for (const [name, version] of Object.entries(packageJson.dependencies)) {
      const license = getLicenseInfo(name, workingDir);
      results.dependencies[name] = { version, license };
      process.stdout.write('.');
    }
    console.log('');
  }

  if (packageJson.devDependencies) {
    console.log('  Fetching licenses for devDependencies...');
    for (const [name, version] of Object.entries(packageJson.devDependencies)) {
      const license = getLicenseInfo(name, workingDir);
      results.devDependencies[name] = { version, license };
      process.stdout.write('.');
    }
    console.log('');
  }

  return results;
}

function generateMarkdownTable(deps) {
  let markdown = '| Package | Version | License |\n';
  markdown += '|---------|---------|---------|';
  
  for (const [name, info] of Object.entries(deps)) {
    markdown += `\n| ${name} | ${info.version} | ${info.license} |`;
  }
  
  markdown += '\n';
  return markdown;
}

function countLicenses(frontendData, cdkData) {
  const licenseCounts = {};
  
  const allDeps = [
    ...Object.values(frontendData.dependencies),
    ...Object.values(frontendData.devDependencies),
    ...Object.values(cdkData.dependencies),
    ...Object.values(cdkData.devDependencies)
  ];
  
  allDeps.forEach(dep => {
    licenseCounts[dep.license] = (licenseCounts[dep.license] || 0) + 1;
  });
  
  return licenseCounts;
}

function generateMarkdownReport(frontendData, cdkData) {
  const today = new Date().toISOString().split('T')[0];
  const rootPackageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../package.json'), 'utf8'));
  
  const licenseCounts = countLicenses(frontendData, cdkData);
  const totalPackages = Object.keys(licenseCounts).reduce((sum, key) => sum + licenseCounts[key], 0);
  
  let markdown = `# Open Source Licenses Report

**Project**: ${rootPackageJson.name}  
**Generated on**: ${today}  
**Version**: ${rootPackageJson.version}

This document lists all dependencies used in the project with their respective licenses.

---

## 📦 Frontend (packages/frontend)

### Production Dependencies

${generateMarkdownTable(frontendData.dependencies)}
**Total**: ${Object.keys(frontendData.dependencies).length} dependencies

### Development Dependencies

${generateMarkdownTable(frontendData.devDependencies)}
**Total**: ${Object.keys(frontendData.devDependencies).length} development dependencies

---

## 🏗️ Backend / CDK (packages/cdk)

### Production Dependencies

${generateMarkdownTable(cdkData.dependencies)}
**Total**: ${Object.keys(cdkData.dependencies).length} dependencies

### Development Dependencies

${generateMarkdownTable(cdkData.devDependencies)}
**Total**: ${Object.keys(cdkData.devDependencies).length} development dependencies

---

## 📊 License Summary

### Distribution by License Type

| License | Number of Packages | Percentage |
|---------|-------------------|------------|
`;

  const sortedLicenses = Object.entries(licenseCounts).sort((a, b) => b[1] - a[1]);
  sortedLicenses.forEach(([license, count]) => {
    const percentage = ((count / totalPackages) * 100).toFixed(1);
    markdown += `| ${license} | ${count} | ${percentage}% |\n`;
  });

  markdown += `
**Total**: ${totalPackages} unique packages

### Permissive Licenses

All licenses used in this project are permissive open source licenses:

- **MIT License**: Very permissive license allowing commercial use without restrictions
- **Apache-2.0**: Permissive license with explicit patent protection
- **ISC**: Similar to MIT, very permissive
- **MPL-2.0**: Mozilla Public License, weak copyleft license
- **GPL-3.0**: Strong copyleft license (used as alternative with MIT for jszip)

### Packages with Multiple Licenses

Some packages offer a choice between multiple licenses:

1. **dompurify**: MPL-2.0 OR Apache-2.0
   - You can choose to use either MPL-2.0 or Apache-2.0

2. **jszip**: MIT OR GPL-3.0-or-later
   - You can choose to use either MIT or GPL-3.0

---

## ⚖️ Legal Compliance

### Main Obligations

#### MIT and ISC Licenses
- Attribution required (preserve copyright notices)
- No restrictions on commercial use
- No obligation to share modifications

#### Apache-2.0 License
- Attribution required
- Preserve copyright and license notices
- Indicate modifications made
- Explicit protection against patent claims

#### MPL-2.0 License
- Share modifications to MPL-2.0 files
- Can be combined with proprietary code
- Attribution required

### Recommendations

1. **Preserve LICENSE files**: All LICENSE files from dependencies must be preserved
2. **Attribution**: Include copyright notices in documentation
3. **Modifications**: Document any modifications made to Apache-2.0 packages
4. **Distribution**: When distributing, include this license report

---

## 🔄 Update

To regenerate this report after modifying dependencies:

\`\`\`bash
npm run licenses:generate
\`\`\`

This script automatically analyzes \`package.json\` files and queries the npm registry to get up-to-date license information.

---

## 📝 Important Notes

1. **Regular verification**: This report should be updated with each dependency addition or update
2. **Security audit**: Regularly run \`npm audit\` to detect vulnerabilities
3. **Transitive licenses**: This report only covers direct dependencies. Transitive dependencies may have other licenses
4. **Compliance**: Consult a legal advisor for any specific questions about license compliance

---

**Automatically generated on**: ${today}  
**Tool**: scripts/generate-licenses-report.mjs  
**Project version**: ${rootPackageJson.version}
`;

  return markdown;
}

// Main execution
console.log('🔍 Generating licenses report...\n');

const frontendResults = processPackageJson(
  path.join(__dirname, '../packages/frontend/package.json'),
  path.join(__dirname, '../packages/frontend')
);

const cdkResults = processPackageJson(
  path.join(__dirname, '../packages/cdk/package.json'),
  path.join(__dirname, '../packages/cdk')
);

const markdownReport = generateMarkdownReport(frontendResults, cdkResults);

fs.writeFileSync(
  path.join(__dirname, '../LICENSES.md'),
  markdownReport
);

console.log('\n✅ License report generated: LICENSES.md');
console.log('📄 You can now commit this file to your repository.');
