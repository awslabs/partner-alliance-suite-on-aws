// Mock pour PptxGenJS
export default class PptxGenJS {
  private slides: any[] = [];
  private metadata: any = {};

  constructor() {
    // Mock constructor
  }

  // Mock des méthodes principales
  addSlide(options?: any) {
    const slide = {
      addText: jest.fn(),
      addTable: jest.fn(),
      addShape: jest.fn(),
      addImage: jest.fn(),
      ...options
    };
    this.slides.push(slide);
    return slide;
  }

  // Mock de la méthode write qui pose problème
  async write(options: { outputType: string }): Promise<Buffer> {
    // Simuler la génération d'un buffer PPTX
    const mockBuffer = Buffer.from('mock-pptx-content');
    return Promise.resolve(mockBuffer);
  }

  // Mock des propriétés de métadonnées
  set author(value: string) {
    this.metadata.author = value;
  }

  set title(value: string) {
    this.metadata.title = value;
  }

  set subject(value: string) {
    this.metadata.subject = value;
  }

  // Getters pour les tests
  get slideCount() {
    return this.slides.length;
  }

  getSlides() {
    return this.slides;
  }

  getMetadata() {
    return this.metadata;
  }
}