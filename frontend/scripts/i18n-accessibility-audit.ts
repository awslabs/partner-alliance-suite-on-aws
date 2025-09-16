#!/usr/bin/env node

/**
 * Script d'audit d'accessibilité pour le système i18n
 * 
 * Vérifie que l'implémentation i18n respecte les standards d'accessibilité
 * et génère un rapport détaillé avec des recommandations.
 */

import { execSync } from 'child_process';
import { writeFileSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { glob } from 'glob';

interface AccessibilityIssue {
  type: 'error' | 'warning' | 'info';
  rule: string;
  description: string;
  file: string;
  line?: number;
  column?: number;
  element?: string;
  suggestion: string;
}

interface AccessibilityReport {
  timestamp: string;
  summary: {
    totalFiles: number;
    totalIssues: number;
    errors: number;
    warnings: number;
    info: number;
    score: number;
  };
  issues: AccessibilityIssue[];
  recommendations: string[];
  wcagCompliance: {
    level: 'A' | 'AA' | 'AAA' | 'Non-compliant';
    passedCriteria: string[];
    failedCriteria: string[];
  };
}

class I18nAccessibilityAuditor {
  private issues: AccessibilityIssue[] = [];
  private filesScanned = 0;

  async runAudit(): Promise<AccessibilityReport> {
    console.log('🔍 Démarrage de l\'audit d\'accessibilité i18n...\n');

    // Auditer les différents aspects
    await this.auditAriaLabels();
    await this.auditFormLabels();
    await this.auditHeadingStructure();
    await this.auditKeyboardNavigation();
    await this.auditColorContrast();
    await this.auditLanguageAttributes();
    await this.auditScreenReaderContent();
    await this.auditFocusManagement();

    return this.generateReport();
  }

  private async auditAriaLabels(): Promise<void> {
    console.log('📋 Audit des aria-labels...');
    
    const svelteFiles = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    for (const file of svelteFiles) {
      this.filesScanned++;
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les boutons sans aria-label ou texte
      const buttonMatches = content.matchAll(/<button[^>]*>/g);
      for (const match of buttonMatches) {
        const buttonTag = match[0];
        const hasAriaLabel = buttonTag.includes('aria-label');
        const hasText = !buttonTag.includes('/>') && !buttonTag.includes('></button>');
        
        if (!hasAriaLabel && !hasText) {
          this.issues.push({
            type: 'error',
            rule: 'ARIA_LABEL_MISSING',
            description: 'Bouton sans aria-label ni texte visible',
            file,
            element: buttonTag,
            suggestion: 'Ajouter un aria-label traduit: aria-label={$_(\'action.description\')}'
          });
        }
      }
      
      // Vérifier les aria-labels codés en dur
      const hardcodedAriaLabels = content.matchAll(/aria-label=["']([^"']*?)["']/g);
      for (const match of hardcodedAriaLabels) {
        const label = match[1];
        if (!label.includes('$_') && !label.includes('{') && /[a-zA-Z]/.test(label)) {
          this.issues.push({
            type: 'warning',
            rule: 'HARDCODED_ARIA_LABEL',
            description: `Aria-label codé en dur: "${label}"`,
            file,
            element: match[0],
            suggestion: `Remplacer par: aria-label={$_('appropriate.key')}`
          });
        }
      }
    }
  }

  private async auditFormLabels(): Promise<void> {
    console.log('📝 Audit des labels de formulaire...');
    
    const svelteFiles = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    for (const file of svelteFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les inputs sans label
      const inputMatches = content.matchAll(/<input[^>]*>/g);
      for (const match of inputMatches) {
        const inputTag = match[0];
        const hasId = inputTag.match(/id=["']([^"']*?)["']/);
        
        if (hasId) {
          const inputId = hasId[1];
          const hasLabel = content.includes(`for="${inputId}"`);
          const hasAriaLabel = inputTag.includes('aria-label');
          const hasAriaLabelledBy = inputTag.includes('aria-labelledby');
          
          if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
            this.issues.push({
              type: 'error',
              rule: 'INPUT_MISSING_LABEL',
              description: `Input sans label associé: ${inputId}`,
              file,
              element: inputTag,
              suggestion: 'Ajouter un <label for="' + inputId + '">{$_(\'form.label\')}</label>'
            });
          }
        }
      }
      
      // Vérifier les labels codés en dur
      const labelMatches = content.matchAll(/<label[^>]*>([^<]*?)</g);
      for (const match of labelMatches) {
        const labelText = match[1].trim();
        if (labelText && !labelText.includes('$_') && !labelText.includes('{') && /[a-zA-Z]/.test(labelText)) {
          this.issues.push({
            type: 'warning',
            rule: 'HARDCODED_LABEL',
            description: `Label codé en dur: "${labelText}"`,
            file,
            element: match[0],
            suggestion: `Remplacer par: {$_('form.label.key')}`
          });
        }
      }
    }
  }

  private async auditHeadingStructure(): Promise<void> {
    console.log('📑 Audit de la structure des titres...');
    
    const svelteFiles = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    for (const file of svelteFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les titres codés en dur
      const headingMatches = content.matchAll(/<h([1-6])[^>]*>([^<]*?)</g);
      for (const match of headingMatches) {
        const level = match[1];
        const headingText = match[2].trim();
        
        if (headingText && !headingText.includes('$_') && !headingText.includes('{') && /[a-zA-Z]/.test(headingText)) {
          this.issues.push({
            type: 'warning',
            rule: 'HARDCODED_HEADING',
            description: `Titre H${level} codé en dur: "${headingText}"`,
            file,
            element: match[0],
            suggestion: `Remplacer par: {$_('heading.key')}`
          });
        }
      }
      
      // Vérifier la hiérarchie des titres (simplifiée)
      const headings = Array.from(content.matchAll(/<h([1-6])/g));
      let previousLevel = 0;
      
      for (const heading of headings) {
        const currentLevel = parseInt(heading[1]);
        
        if (currentLevel > previousLevel + 1) {
          this.issues.push({
            type: 'warning',
            rule: 'HEADING_HIERARCHY_SKIP',
            description: `Saut dans la hiérarchie des titres: H${previousLevel} vers H${currentLevel}`,
            file,
            element: heading[0],
            suggestion: 'Respecter la hiérarchie des titres (H1, H2, H3, etc.)'
          });
        }
        
        previousLevel = currentLevel;
      }
    }
  }

  private async auditKeyboardNavigation(): Promise<void> {
    console.log('⌨️ Audit de la navigation au clavier...');
    
    const svelteFiles = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    for (const file of svelteFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les éléments interactifs sans tabindex approprié
      const interactiveElements = content.matchAll(/<(div|span)[^>]*on:(click|keydown|keyup)[^>]*>/g);
      for (const match of interactiveElements) {
        const element = match[0];
        const hasTabindex = element.includes('tabindex');
        const hasRole = element.includes('role=');
        
        if (!hasTabindex && !hasRole) {
          this.issues.push({
            type: 'warning',
            rule: 'INTERACTIVE_ELEMENT_NOT_FOCUSABLE',
            description: 'Élément interactif non focusable au clavier',
            file,
            element,
            suggestion: 'Ajouter tabindex="0" et role="button" ou utiliser un vrai bouton'
          });
        }
      }
      
      // Vérifier les skip links
      const hasSkipLinks = content.includes('skip') && content.includes('main');
      if (file.includes('layout') && !hasSkipLinks) {
        this.issues.push({
          type: 'info',
          rule: 'MISSING_SKIP_LINKS',
          description: 'Liens de saut manquants dans le layout',
          file,
          suggestion: 'Ajouter des liens de saut vers le contenu principal'
        });
      }
    }
  }

  private async auditColorContrast(): Promise<void> {
    console.log('🎨 Audit du contraste des couleurs...');
    
    const cssFiles = await glob('src/**/*.{css,scss,svelte}', { cwd: process.cwd() });
    
    for (const file of cssFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les couleurs potentiellement problématiques (simplifiée)
      const colorMatches = content.matchAll(/color:\s*([^;]+);/g);
      for (const match of colorMatches) {
        const color = match[1].trim();
        
        // Détecter les couleurs claires qui pourraient poser des problèmes de contraste
        if (color.includes('#') && (color.includes('fff') || color.includes('eee') || color.includes('ddd'))) {
          this.issues.push({
            type: 'info',
            rule: 'POTENTIAL_CONTRAST_ISSUE',
            description: `Couleur potentiellement problématique pour le contraste: ${color}`,
            file,
            element: match[0],
            suggestion: 'Vérifier le contraste avec un outil comme WebAIM Contrast Checker'
          });
        }
      }
    }
  }

  private async auditLanguageAttributes(): Promise<void> {
    console.log('🌐 Audit des attributs de langue...');
    
    const htmlFiles = await glob('src/**/*.{html,svelte}', { cwd: process.cwd() });
    
    for (const file of htmlFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier l'attribut lang sur html
      if (file.includes('app.html')) {
        const hasLangAttribute = content.includes('lang=');
        if (!hasLangAttribute) {
          this.issues.push({
            type: 'error',
            rule: 'MISSING_LANG_ATTRIBUTE',
            description: 'Attribut lang manquant sur l\'élément html',
            file,
            suggestion: 'Ajouter lang="{locale}" sur l\'élément html'
          });
        }
      }
      
      // Vérifier les changements de langue dans le contenu
      const foreignTextMatches = content.matchAll(/[""''«»]/g);
      if (foreignTextMatches && file.includes('.svelte')) {
        this.issues.push({
          type: 'info',
          rule: 'POTENTIAL_FOREIGN_TEXT',
          description: 'Texte potentiellement dans une langue différente détecté',
          file,
          suggestion: 'Vérifier si le texte nécessite un attribut lang spécifique'
        });
      }
    }
  }

  private async auditScreenReaderContent(): Promise<void> {
    console.log('👁️ Audit du contenu pour lecteurs d\'écran...');
    
    const svelteFiles = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    for (const file of svelteFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les éléments cachés visuellement mais accessibles aux lecteurs d'écran
      const srOnlyElements = content.matchAll(/class=["'][^"']*sr-only[^"']*["']/g);
      const hasScreenReaderContent = srOnlyElements.next().value;
      
      // Vérifier les images sans alt
      const imgMatches = content.matchAll(/<img[^>]*>/g);
      for (const match of imgMatches) {
        const imgTag = match[0];
        const hasAlt = imgTag.includes('alt=');
        
        if (!hasAlt) {
          this.issues.push({
            type: 'error',
            rule: 'IMAGE_MISSING_ALT',
            description: 'Image sans attribut alt',
            file,
            element: imgTag,
            suggestion: 'Ajouter alt={$_(\'image.description\')} ou alt="" si décorative'
          });
        }
      }
      
      // Vérifier les aria-hidden sur du contenu important
      const ariaHiddenMatches = content.matchAll(/aria-hidden=["']true["'][^>]*>([^<]+)</g);
      for (const match of ariaHiddenMatches) {
        const hiddenContent = match[1].trim();
        if (hiddenContent.length > 20) { // Contenu substantiel caché
          this.issues.push({
            type: 'warning',
            rule: 'IMPORTANT_CONTENT_HIDDEN',
            description: `Contenu important potentiellement caché aux lecteurs d'écran: "${hiddenContent.substring(0, 50)}..."`,
            file,
            element: match[0],
            suggestion: 'Vérifier si ce contenu doit être accessible aux lecteurs d\'écran'
          });
        }
      }
    }
  }

  private async auditFocusManagement(): Promise<void> {
    console.log('🎯 Audit de la gestion du focus...');
    
    const svelteFiles = await glob('src/**/*.svelte', { cwd: process.cwd() });
    
    for (const file of svelteFiles) {
      const content = readFileSync(file, 'utf8');
      
      // Vérifier les éléments avec tabindex négatif
      const negativeTabindexMatches = content.matchAll(/tabindex=["']-\d+["']/g);
      for (const match of negativeTabindexMatches) {
        this.issues.push({
          type: 'info',
          rule: 'NEGATIVE_TABINDEX_USAGE',
          description: 'Utilisation de tabindex négatif détectée',
          file,
          element: match[0],
          suggestion: 'Vérifier que l\'élément est correctement géré par JavaScript pour le focus'
        });
      }
      
      // Vérifier les focus() dans le code JavaScript
      const focusCallMatches = content.matchAll(/\.focus\(\)/g);
      for (const match of focusCallMatches) {
        this.issues.push({
          type: 'info',
          rule: 'PROGRAMMATIC_FOCUS',
          description: 'Focus programmatique détecté',
          file,
          element: match[0],
          suggestion: 'Vérifier que le focus est géré correctement lors des changements de langue'
        });
      }
    }
  }

  private generateReport(): AccessibilityReport {
    const errors = this.issues.filter(i => i.type === 'error').length;
    const warnings = this.issues.filter(i => i.type === 'warning').length;
    const info = this.issues.filter(i => i.type === 'info').length;
    
    // Calcul du score (100 - pénalités)
    let score = 100;
    score -= errors * 10; // -10 points par erreur
    score -= warnings * 3; // -3 points par warning
    score -= info * 1; // -1 point par info
    score = Math.max(0, score);

    const wcagCompliance = this.assessWCAGCompliance();
    const recommendations = this.generateRecommendations();

    return {
      timestamp: new Date().toISOString(),
      summary: {
        totalFiles: this.filesScanned,
        totalIssues: this.issues.length,
        errors,
        warnings,
        info,
        score
      },
      issues: this.issues,
      recommendations,
      wcagCompliance
    };
  }

  private assessWCAGCompliance(): AccessibilityReport['wcagCompliance'] {
    const criticalErrors = this.issues.filter(i => 
      i.type === 'error' && 
      ['ARIA_LABEL_MISSING', 'INPUT_MISSING_LABEL', 'IMAGE_MISSING_ALT', 'MISSING_LANG_ATTRIBUTE'].includes(i.rule)
    );

    const passedCriteria: string[] = [];
    const failedCriteria: string[] = [];

    // WCAG 2.1 Level A criteria (simplified assessment)
    if (criticalErrors.length === 0) {
      passedCriteria.push('1.1.1 Non-text Content');
      passedCriteria.push('1.3.1 Info and Relationships');
      passedCriteria.push('2.1.1 Keyboard');
      passedCriteria.push('3.1.1 Language of Page');
      passedCriteria.push('4.1.2 Name, Role, Value');
    } else {
      if (this.issues.some(i => i.rule === 'IMAGE_MISSING_ALT')) {
        failedCriteria.push('1.1.1 Non-text Content');
      }
      if (this.issues.some(i => i.rule === 'INPUT_MISSING_LABEL' || i.rule === 'ARIA_LABEL_MISSING')) {
        failedCriteria.push('1.3.1 Info and Relationships');
        failedCriteria.push('4.1.2 Name, Role, Value');
      }
      if (this.issues.some(i => i.rule === 'INTERACTIVE_ELEMENT_NOT_FOCUSABLE')) {
        failedCriteria.push('2.1.1 Keyboard');
      }
      if (this.issues.some(i => i.rule === 'MISSING_LANG_ATTRIBUTE')) {
        failedCriteria.push('3.1.1 Language of Page');
      }
    }

    let level: AccessibilityReport['wcagCompliance']['level'];
    if (failedCriteria.length === 0) {
      level = this.issues.filter(i => i.type === 'warning').length === 0 ? 'AA' : 'A';
    } else {
      level = 'Non-compliant';
    }

    return {
      level,
      passedCriteria,
      failedCriteria
    };
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = [];
    
    const errorTypes = [...new Set(this.issues.filter(i => i.type === 'error').map(i => i.rule))];
    const warningTypes = [...new Set(this.issues.filter(i => i.type === 'warning').map(i => i.rule))];

    if (errorTypes.includes('ARIA_LABEL_MISSING')) {
      recommendations.push('Ajouter des aria-labels traduits à tous les boutons et éléments interactifs');
    }

    if (errorTypes.includes('INPUT_MISSING_LABEL')) {
      recommendations.push('Associer tous les champs de formulaire avec des labels traduits');
    }

    if (errorTypes.includes('IMAGE_MISSING_ALT')) {
      recommendations.push('Ajouter des attributs alt traduits à toutes les images');
    }

    if (warningTypes.includes('HARDCODED_ARIA_LABEL') || warningTypes.includes('HARDCODED_LABEL')) {
      recommendations.push('Remplacer tous les textes d\'accessibilité codés en dur par des traductions dynamiques');
    }

    if (warningTypes.includes('HARDCODED_HEADING')) {
      recommendations.push('Traduire tous les titres et maintenir une hiérarchie cohérente');
    }

    if (this.issues.some(i => i.rule === 'POTENTIAL_CONTRAST_ISSUE')) {
      recommendations.push('Vérifier et améliorer le contraste des couleurs pour respecter WCAG AA');
    }

    if (this.issues.some(i => i.rule === 'MISSING_SKIP_LINKS')) {
      recommendations.push('Ajouter des liens de saut traduits pour améliorer la navigation au clavier');
    }

    if (recommendations.length === 0) {
      recommendations.push('L\'audit n\'a détecté aucun problème majeur d\'accessibilité i18n');
    }

    return recommendations;
  }

  saveReport(report: AccessibilityReport): void {
    const reportsDir = join(process.cwd(), 'reports');
    if (!existsSync(reportsDir)) {
      mkdirSync(reportsDir, { recursive: true });
    }

    const filename = `i18n-accessibility-${new Date().toISOString().split('T')[0]}.json`;
    const filepath = join(reportsDir, filename);
    
    writeFileSync(filepath, JSON.stringify(report, null, 2));
    console.log(`\n📄 Rapport sauvegardé: ${filepath}`);
  }

  printSummary(report: AccessibilityReport): void {
    console.log('\n' + '='.repeat(60));
    console.log('♿ RAPPORT D\'ACCESSIBILITÉ I18N');
    console.log('='.repeat(60));
    
    console.log(`\n🎯 Score d'accessibilité: ${report.summary.score}/100`);
    console.log(`📊 Fichiers analysés: ${report.summary.totalFiles}`);
    console.log(`🔍 Problèmes détectés: ${report.summary.totalIssues}`);
    console.log(`❌ Erreurs: ${report.summary.errors}`);
    console.log(`⚠️  Avertissements: ${report.summary.warnings}`);
    console.log(`ℹ️  Informations: ${report.summary.info}`);
    
    console.log(`\n🏆 Niveau WCAG: ${report.wcagCompliance.level}`);
    
    if (report.wcagCompliance.passedCriteria.length > 0) {
      console.log('\n✅ Critères WCAG respectés:');
      report.wcagCompliance.passedCriteria.forEach(criteria => {
        console.log(`   • ${criteria}`);
      });
    }
    
    if (report.wcagCompliance.failedCriteria.length > 0) {
      console.log('\n❌ Critères WCAG non respectés:');
      report.wcagCompliance.failedCriteria.forEach(criteria => {
        console.log(`   • ${criteria}`);
      });
    }

    console.log('\n📋 RECOMMANDATIONS:');
    report.recommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec}`);
    });

    if (report.issues.length > 0) {
      console.log('\n🔍 PROBLÈMES DÉTECTÉS:');
      
      // Grouper par type
      const errorIssues = report.issues.filter(i => i.type === 'error');
      const warningIssues = report.issues.filter(i => i.type === 'warning');
      const infoIssues = report.issues.filter(i => i.type === 'info');

      if (errorIssues.length > 0) {
        console.log('\n❌ ERREURS:');
        errorIssues.slice(0, 5).forEach(issue => {
          console.log(`   • ${issue.description} (${issue.file})`);
          console.log(`     💡 ${issue.suggestion}`);
        });
        if (errorIssues.length > 5) {
          console.log(`   ... et ${errorIssues.length - 5} autres erreurs`);
        }
      }

      if (warningIssues.length > 0) {
        console.log('\n⚠️  AVERTISSEMENTS:');
        warningIssues.slice(0, 3).forEach(issue => {
          console.log(`   • ${issue.description} (${issue.file})`);
          console.log(`     💡 ${issue.suggestion}`);
        });
        if (warningIssues.length > 3) {
          console.log(`   ... et ${warningIssues.length - 3} autres avertissements`);
        }
      }
    }

    // Évaluation globale
    console.log('\n' + '='.repeat(60));
    if (report.summary.score >= 90) {
      console.log('🎉 EXCELLENT: L\'accessibilité i18n est optimale!');
    } else if (report.summary.score >= 75) {
      console.log('👍 BON: L\'accessibilité i18n est acceptable avec quelques améliorations possibles.');
    } else if (report.summary.score >= 60) {
      console.log('⚠️  MOYEN: L\'accessibilité i18n nécessite des améliorations importantes.');
    } else {
      console.log('🚨 CRITIQUE: L\'accessibilité i18n est insuffisante et nécessite une attention immédiate.');
    }
    console.log('='.repeat(60));
  }
}

// Exécution de l'audit
async function main() {
  const auditor = new I18nAccessibilityAuditor();
  
  try {
    const report = await auditor.runAudit();
    auditor.saveReport(report);
    auditor.printSummary(report);
    
    // Exit code basé sur le score d'accessibilité
    const exitCode = report.summary.score >= 75 ? 0 : 1;
    process.exit(exitCode);
  } catch (error) {
    console.error('❌ Erreur lors de l\'audit d\'accessibilité:', error);
    process.exit(1);
  }
}

// Run the main function if this script is executed directly
main();