const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const glob = require('glob');

async function buildLambdas() {
    console.log('🔨 Building Lambda functions with esbuild...');

    // Nettoyer le répertoire de sortie
    const outDir = path.join(__dirname, '../dist/src');
    if (fs.existsSync(outDir)) {
        fs.rmSync(outDir, { recursive: true, force: true });
    }
    fs.mkdirSync(outDir, { recursive: true });

    // Trouver tous les handlers Lambda (excluding index.ts barrel exports)
    const handlerPatterns = [
        'src/domains/*/handler.ts',
        'src/domains/*/handler-*.ts',
        'src/domains/*/handlers/*.ts',
        'src/shared/cleanup/*-handler.ts'
    ];
    
    // Patterns to exclude (barrel exports that duplicate code)
    const excludePatterns = [
        '**/index.ts',
        '**/handlers/index.ts'
    ];

    const handlerFiles = [];
    for (const pattern of handlerPatterns) {
        const files = glob.sync(pattern, { 
            cwd: path.join(__dirname, '..'),
            ignore: excludePatterns  // Exclude barrel exports
        });
        handlerFiles.push(...files);
    }

    console.log(`📁 Found ${handlerFiles.length} handler files:`);
    handlerFiles.forEach(file => console.log(`   - ${file}`));

    // Configuration esbuild commune
    const baseConfig = {
        platform: 'node',
        target: 'node18',
        format: 'cjs',
        bundle: true,
        minify: true, // Minify for production (saves 20-30% bundle size)
        sourcemap: false,
        external: [
            // AWS SDK v3 est disponible dans l'environnement Lambda
            '@aws-sdk/*'
        ],
        outdir: outDir,
        entryPoints: handlerFiles.map(file => path.join(__dirname, '..', file)),
        outbase: path.join(__dirname, '../src'),
        metafile: true,
        logLevel: 'info'
    };

    try {
        const result = await esbuild.build(baseConfig);

        console.log('✅ Lambda build completed successfully!');

        // Afficher les informations de build
        if (result.metafile) {
            const outputs = Object.keys(result.metafile.outputs);
            console.log(`📦 Generated ${outputs.length} output files:`);

            outputs.forEach(output => {
                const relativePath = path.relative(outDir, output);
                const stats = fs.statSync(output);
                const sizeKB = Math.round(stats.size / 1024);
                console.log(`   - ${relativePath} (${sizeKB} KB)`);
            });
        }

        // Vérifier que les dépendances sont bien incluses
        console.log('\n🔍 Checking bundled dependencies...');
        const sampleOutput = path.join(outDir, 'domains/narratives/handler.js');
        if (fs.existsSync(sampleOutput)) {
            const content = fs.readFileSync(sampleOutput, 'utf8');
            const hasUuid = content.includes('randomUUID') || content.includes('uuid');
            const hasNodeFetch = content.includes('node-fetch') || content.includes('fetch');

            console.log(`   - UUID functionality: ${hasUuid ? '✅' : '❌'}`);
            console.log(`   - Node-fetch bundled: ${hasNodeFetch ? '✅' : '❌'}`);
        }

        // Vérifier PptxGenJS dans le handler SWOT (plus gros fichier)
        const swotOutput = path.join(outDir, 'domains/swot/handler.js');
        if (fs.existsSync(swotOutput)) {
            const content = fs.readFileSync(swotOutput, 'utf8');
            const hasPptxgen = content.includes('pptxgenjs') || content.includes('PptxGenJS');
            console.log(`   - PptxGenJS bundled: ${hasPptxgen ? '✅' : '❌'}`);
        }

    } catch (error) {
        console.error('❌ Lambda build failed:', error);
        process.exit(1);
    }
}

// Exécuter le build
if (require.main === module) {
    buildLambdas().catch(console.error);
}

module.exports = { buildLambdas };