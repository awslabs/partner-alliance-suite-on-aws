import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from 'docx';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import type { Narrative } from '../../shared-types';

/**
 * Service pour l'export des narratives au format DOCX
 */
export class NarrativeExportService {
  /**
   * Exporte un narrative au format DOCX
   * @param narrative Le narrative à exporter
   * @param sourceName Le nom de la source (matrice de solutions ou CVP)
   * @returns Un Blob contenant le document DOCX
   */
  static async exportToDocx(narrative: Narrative, sourceName: string): Promise<Blob> {
    try {
      // Convertir le contenu Markdown en HTML pour l'analyse
      const html = marked.parse(narrative.content);
      
      // Sanitize HTML pour éviter les injections XSS
      const sanitizedHtml = DOMPurify.sanitize(html as string);
      
      // Créer un élément DOM temporaire pour analyser le HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = sanitizedHtml;
      
      // Créer le document DOCX
      const doc = new Document({
        title: `Narrative - ${sourceName}`,
        description: 'Document généré automatiquement',
        styles: {
          paragraphStyles: [
            {
              id: 'Normal',
              name: 'Normal',
              run: {
                font: 'Calibri',
                size: 22, // 11pt * 2
              },
              paragraph: {
                spacing: {
                  line: 276, // 1.15 * 240
                },
              },
            },
            {
              id: 'Heading1',
              name: 'Heading 1',
              run: {
                font: 'Calibri',
                size: 32, // 16pt * 2
                bold: true,
                color: '2E74B5',
              },
              paragraph: {
                spacing: {
                  before: 240, // 12pt * 20
                  after: 120, // 6pt * 20
                },
              },
            },
            {
              id: 'Heading2',
              name: 'Heading 2',
              run: {
                font: 'Calibri',
                size: 28, // 14pt * 2
                bold: true,
                color: '2E74B5',
              },
              paragraph: {
                spacing: {
                  before: 200, // 10pt * 20
                  after: 120, // 6pt * 20
                },
              },
            },
            {
              id: 'Heading3',
              name: 'Heading 3',
              run: {
                font: 'Calibri',
                size: 26, // 13pt * 2
                bold: true,
                color: '2E74B5',
              },
              paragraph: {
                spacing: {
                  before: 160, // 8pt * 20
                  after: 80, // 4pt * 20
                },
              },
            },
          ],
        },
        sections: [
          {
            properties: {
              page: {
                margin: {
                  top: 720, // 0.5 inch = 720 twips
                  right: 720,
                  bottom: 720,
                  left: 720,
                },
              },
            },
            children: [
              // En-tête avec le titre et la date
              new Paragraph({
                children: [
                  new TextRun({
                    text: sourceName,
                    bold: true,
                    size: 36, // 18pt * 2
                  }),
                ],
                heading: HeadingLevel.HEADING_1,
                alignment: AlignmentType.CENTER,
                border: {
                  bottom: {
                    color: "auto",
                    space: 1,
                    style: BorderStyle.SINGLE,
                    size: 6,
                  },
                },
              }),
              
              new Paragraph({
                children: [
                  new TextRun({
                    text: `Version ${narrative.version} - ${new Date(narrative.createdAt).toLocaleDateString()}`,
                    italics: true,
                  }),
                ],
                alignment: AlignmentType.CENTER,
                spacing: {
                  after: 400, // 20pt * 20
                },
              }),
              
              // Contenu principal
              ...this.parseHtmlToDocxElements(tempDiv),
              
              // Pied de page
              new Paragraph({
                children: [
                  new TextRun({
                    text: `Document généré le ${new Date().toLocaleDateString()}`,
                    italics: true,
                    size: 18, // 9pt * 2
                  }),
                ],
                alignment: AlignmentType.CENTER,
                spacing: {
                  before: 400, // 20pt * 20
                },
                border: {
                  top: {
                    color: "auto",
                    space: 1,
                    style: BorderStyle.SINGLE,
                    size: 6,
                  },
                },
              }),
            ],
          },
        ],
      });
      
      // Générer le fichier DOCX
      const buffer = await Packer.toBuffer(doc);
      
      // Créer un Blob à partir du buffer
      return new Blob([buffer], { 
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' 
      });
    } catch (error) {
      console.error('Erreur lors de l\'export DOCX:', error);
      throw new Error('Erreur lors de la génération du document DOCX');
    }
  }
  
  /**
   * Télécharge un narrative au format DOCX
   * @param narrative Le narrative à télécharger
   * @param sourceName Le nom de la source (matrice de solutions ou CVP)
   */
  static async downloadDocx(narrative: Narrative, sourceName: string): Promise<void> {
    try {
      const blob = await this.exportToDocx(narrative, sourceName);
      
      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      
      // Formater le nom du fichier
      const sanitizedName = sourceName.replace(/[^a-zA-Z0-9\-_]/g, '_');
      const timestamp = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const fileName = `narrative_${sanitizedName}_v${narrative.version}_${timestamp}.docx`;
      
      link.href = url;
      link.download = fileName;
      
      // Déclencher le téléchargement
      document.body.appendChild(link);
      link.click();
      
      // Nettoyer
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur lors du téléchargement du DOCX:', error);
      throw error;
    }
  }
  
  /**
   * Parse les éléments HTML en éléments DOCX
   * @param container L'élément HTML à parser
   * @returns Un tableau d'éléments DOCX
   */
  private static parseHtmlToDocxElements(container: HTMLElement): Paragraph[] {
    const elements: Paragraph[] = [];
    
    // Parcourir les nœuds enfants
    for (const node of Array.from(container.childNodes)) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as HTMLElement;
        
        // Traiter les différents types d'éléments
        switch (element.tagName.toLowerCase()) {
          case 'h1':
            elements.push(new Paragraph({
              text: element.textContent || '',
              heading: HeadingLevel.HEADING_1,
            }));
            break;
            
          case 'h2':
            elements.push(new Paragraph({
              text: element.textContent || '',
              heading: HeadingLevel.HEADING_2,
            }));
            break;
            
          case 'h3':
            elements.push(new Paragraph({
              text: element.textContent || '',
              heading: HeadingLevel.HEADING_3,
            }));
            break;
            
          case 'p':
            elements.push(new Paragraph({
              children: [
                new TextRun({
                  text: element.textContent || '',
                }),
              ],
            }));
            break;
            
          case 'ul':
            // Traiter chaque élément de liste à puces
            for (const li of Array.from(element.querySelectorAll('li'))) {
              elements.push(new Paragraph({
                children: [
                  new TextRun({
                    text: '• ' + (li.textContent || ''),
                  }),
                ],
                indent: {
                  left: 720, // 0.5 inch = 720 twips
                },
              }));
            }
            break;
            
          case 'ol':
            // Traiter chaque élément de liste numérotée
            Array.from(element.querySelectorAll('li')).forEach((li, index) => {
              elements.push(new Paragraph({
                children: [
                  new TextRun({
                    text: `${index + 1}. ${li.textContent || ''}`,
                  }),
                ],
                indent: {
                  left: 720, // 0.5 inch = 720 twips
                },
              }));
            });
            break;
            
          case 'blockquote':
            elements.push(new Paragraph({
              children: [
                new TextRun({
                  text: element.textContent || '',
                  italics: true,
                }),
              ],
              indent: {
                left: 720, // 0.5 inch = 720 twips
              },
              border: {
                left: {
                  color: "auto",
                  space: 1,
                  style: BorderStyle.SINGLE,
                  size: 6,
                },
              },
            }));
            break;
            
          case 'hr':
            elements.push(new Paragraph({
              border: {
                bottom: {
                  color: "auto",
                  space: 1,
                  style: BorderStyle.SINGLE,
                  size: 6,
                },
              },
            }));
            break;
            
          case 'strong':
          case 'b':
            elements.push(new Paragraph({
              children: [
                new TextRun({
                  text: element.textContent || '',
                  bold: true,
                }),
              ],
            }));
            break;
            
          case 'em':
          case 'i':
            elements.push(new Paragraph({
              children: [
                new TextRun({
                  text: element.textContent || '',
                  italics: true,
                }),
              ],
            }));
            break;
            
          default:
            // Récursion pour les autres éléments conteneurs
            if (element.childNodes.length > 0) {
              elements.push(...this.parseHtmlToDocxElements(element));
            } else if (element.textContent && element.textContent.trim() !== '') {
              elements.push(new Paragraph({
                children: [
                  new TextRun({
                    text: element.textContent,
                  }),
                ],
              }));
            }
        }
      } else if (node.nodeType === Node.TEXT_NODE && node.textContent && node.textContent.trim() !== '') {
        // Traiter les nœuds texte
        elements.push(new Paragraph({
          children: [
            new TextRun({
              text: node.textContent,
            }),
          ],
        }));
      }
    }
    
    return elements;
  }
  
  /**
   * Estime la taille du fichier DOCX en fonction du contenu
   * @param content Le contenu Markdown du narrative
   * @returns La taille estimée en Mo
   */
  static estimateFileSize(content: string): number {
    // Estimation basique : 
    // - Document de base : ~0.05 Mo
    // - Par caractère : ~0.0001 Mo
    
    const baseSize = 0.05;
    const charSize = 0.0001;
    
    const estimatedSize = baseSize + (content.length * charSize);
    
    return Math.round(estimatedSize * 100) / 100; // Arrondir à 2 décimales
  }
}