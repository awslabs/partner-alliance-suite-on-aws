#!/usr/bin/env node

/**
 * Script unifié pour la gestion du système SVG
 * Remplace tous les scripts SVG redondants par une interface unique
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SVGUnified {
  constructor() {
    this.frontendDir = path.join(__dirname, '..');
  }

  async run() {
    const args = process.argv.slice(2);
    const command = args[0] || 'help';
    
    console.log('🎯 SVG Unified - Gestionnaire unifié du système SVG\n');
    
    try {
      switch (command) {
        case 'verify':
          await this.verify();
          break;
        case 'find':
          await this.findInlineSvgs();
          break;
        case 'docs':
          await this.generateDocs();
          break;
        case 'clean':
          await this.cleanUnused();
          break;
        case 'optimize':
          await this.optimize();
          break;
        case 'help':
        default:
          this.showHelp();
          break;
      }
    } catch (error) {
      console.error('❌ Erreur:', error.message);
      process.exit(1);
    }
  }

  async verify() {
    console.log('🔍 Vérification du système SVG...');
    try {
      execSync('node verify-bootstrap-icons.js', { 
        cwd: __dirname, 
        stdio: 'inherit' 
      });
    } catch (error) {
      console.error('❌ Erreur lors de la vérification');
    }
  }

  async findInlineSvgs() {
    console.log('🔍 Recherche des SVG inline...');
    try {
      execSync('node find-inline-svgs.js', { 
        cwd: __dirname, 
        stdio: 'inherit' 
      });
    } catch (error) {
      console.error('❌ Erreur lors de la recherche');
    }
  }

  async generateDocs() {
    console.log('📚 Génération de la documentation...');
    try {
      execSync('node generate-icons-docs.js', { 
        cwd: __dirname, 
        stdio: 'inherit' 
      });
    } catch (error) {
      console.error('❌ Erreur lors de la génération');
    }
  }

  async cleanUnused() {
    console.log('🧹 Nettoyage des icônes inutilisées...');
    try {
      execSync('node clean-unused-icons.js', { 
        cwd: __dirname, 
        stdio: 'inherit' 
      });
    } catch (error) {
      console.error('❌ Erreur lors du nettoyage');
    }
  }

  async optimize() {
    console.log('🚀 Optimisation complète du système SVG...');
    await this.verify();
    await this.findInlineSvgs();
    await this.cleanUnused();
    await this.generateDocs();
    console.log('✅ Optimisation terminée');
  }

  showHelp() {
    console.log(`
Usage: node svg-unified.js <command>

Commands:
  verify    Vérifier le système SVG
  find      Trouver les SVG inline
  docs      Générer la documentation
  clean     Nettoyer les icônes inutilisées
  optimize  Optimisation complète
  help      Afficher cette aide

Examples:
  node svg-unified.js verify
  node svg-unified.js optimize
    `);
  }
}

const svgUnified = new SVGUnified();
svgUnified.run();