import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, UpdateCommand, DeleteCommand, ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';
import { 
  WorkingBackwardsAnalysis, 
  WorkingBackwardsPostIt,
  CreateWorkingBackwardsAnalysisRequest,
  UpdateWorkingBackwardsAnalysisRequest,
  CreateWorkingBackwardsPostItRequest,
  UpdateWorkingBackwardsPostItRequest,
  WorkingBackwardsAnalysisQueryParams
} from '../types';

export class WorkingBackwardsService {
  private docClient: DynamoDBDocumentClient;
  private analysisTableName: string;
  private postItTableName: string;

  constructor(region: string = 'us-east-1') {
    const client = new DynamoDBClient({ region });
    this.docClient = DynamoDBDocumentClient.from(client);
    this.analysisTableName = process.env.WORKING_BACKWARDS_ANALYSIS_TABLE_NAME || 'WorkingBackwardsAnalysis';
    this.postItTableName = process.env.WORKING_BACKWARDS_POSTIT_TABLE_NAME || 'WorkingBackwardsPostIt';
  }

  // ============================================================================
  // WORKING BACKWARDS ANALYSIS OPERATIONS
  // ============================================================================

  /**
   * Créer une nouvelle analyse Working Backwards
   */
  async createAnalysis(request: CreateWorkingBackwardsAnalysisRequest, userId?: string): Promise<WorkingBackwardsAnalysis> {
    const now = new Date().toISOString();
    const analysis: WorkingBackwardsAnalysis = {
      id: randomUUID(),
      cvpId: request.cvpId,
      title: request.title,
      description: request.description,
      postIts: [],
      currentStep: 'customer', // Commencer par la première question
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    };

    const command = new PutCommand({
      TableName: this.analysisTableName,
      Item: analysis
    });

    await this.docClient.send(command);
    return analysis;
  }

  /**
   * Récupérer une analyse Working Backwards par ID
   */
  async getAnalysisById(id: string): Promise<WorkingBackwardsAnalysis | null> {
    const command = new GetCommand({
      TableName: this.analysisTableName,
      Key: { id }
    });

    const result = await this.docClient.send(command);
    return result.Item as WorkingBackwardsAnalysis || null;
  }

  /**
   * Récupérer l'analyse Working Backwards d'une CVP
   */
  async getAnalysisByCvpId(cvpId: string): Promise<WorkingBackwardsAnalysis | null> {
    const command = new ScanCommand({
      TableName: this.analysisTableName,
      FilterExpression: 'cvpId = :cvpId',
      ExpressionAttributeValues: {
        ':cvpId': cvpId
      }
    });

    const result = await this.docClient.send(command);
    const analyses = result.Items as WorkingBackwardsAnalysis[];
    
    // Retourner la première analyse trouvée (il ne devrait y en avoir qu'une par CVP)
    return analyses.length > 0 ? analyses[0] : null;
  }

  /**
   * Mettre à jour une analyse Working Backwards
   */
  async updateAnalysis(request: UpdateWorkingBackwardsAnalysisRequest, userId?: string): Promise<WorkingBackwardsAnalysis> {
    const now = new Date().toISOString();
    
    // Construire l'expression de mise à jour dynamiquement
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    if (request.title !== undefined) {
      updateExpressions.push('#title = :title');
      expressionAttributeNames['#title'] = 'title';
      expressionAttributeValues[':title'] = request.title;
    }

    if (request.description !== undefined) {
      updateExpressions.push('description = :description');
      expressionAttributeValues[':description'] = request.description;
    }

    if (request.postIts !== undefined) {
      updateExpressions.push('postIts = :postIts');
      expressionAttributeValues[':postIts'] = request.postIts;
    }

    if (request.currentStep !== undefined) {
      updateExpressions.push('currentStep = :currentStep');
      expressionAttributeValues[':currentStep'] = request.currentStep;
    }

    if (request.isCompleted !== undefined) {
      updateExpressions.push('isCompleted = :isCompleted');
      expressionAttributeValues[':isCompleted'] = request.isCompleted;
    }

    // Toujours mettre à jour updatedAt et updatedBy
    updateExpressions.push('updatedAt = :updatedAt');
    expressionAttributeValues[':updatedAt'] = now;

    if (userId) {
      updateExpressions.push('updatedBy = :updatedBy');
      expressionAttributeValues[':updatedBy'] = userId;
    }

    const command = new UpdateCommand({
      TableName: this.analysisTableName,
      Key: { id: request.id },
      UpdateExpression: `SET ${updateExpressions.join(', ')}`,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? expressionAttributeNames : undefined,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    });

    const result = await this.docClient.send(command);
    return result.Attributes as WorkingBackwardsAnalysis;
  }

  /**
   * Supprimer une analyse Working Backwards
   */
  async deleteAnalysis(id: string): Promise<void> {
    // Supprimer d'abord tous les post-its associés
    await this.deleteAllPostItsByAnalysisId(id);

    // Puis supprimer l'analyse
    const command = new DeleteCommand({
      TableName: this.analysisTableName,
      Key: { id }
    });

    await this.docClient.send(command);
  }

  // ============================================================================
  // WORKING BACKWARDS POST-IT OPERATIONS
  // ============================================================================

  /**
   * Créer un nouveau post-it
   */
  async createPostIt(request: CreateWorkingBackwardsPostItRequest, userId?: string): Promise<WorkingBackwardsPostIt> {
    console.log('🔄 Création post-it:', { request, userId });
    
    const now = new Date().toISOString();
    const postIt: WorkingBackwardsPostIt = {
      id: randomUUID(),
      content: request.content,
      question: request.question,
      votes: 0,
      position: request.position,
      connections: [],
      stackParentId: request.stackParentId || undefined,
      stackChildren: request.stackChildren || [],
      stackOrder: request.stackOrder || 0,
      connectionsRight: request.connectionsRight || [],
      connectionsLeft: request.connectionsLeft || [],
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
      updatedBy: userId
    };

    const command = new PutCommand({
      TableName: this.postItTableName,
      Item: {
        ...postIt,
        analysisId: request.analysisId // Ajouter l'ID de l'analyse pour les requêtes
      }
    });

    try {
      await this.docClient.send(command);
      console.log('✅ Post-it créé avec succès:', postIt.id);
      return postIt;
    } catch (error) {
      console.error('❌ Erreur création post-it:', error);
      throw error;
    }
  }

  /**
   * Récupérer un post-it par ID
   */
  async getPostItById(id: string): Promise<WorkingBackwardsPostIt | null> {
    const command = new GetCommand({
      TableName: this.postItTableName,
      Key: { id }
    });

    const result = await this.docClient.send(command);
    return result.Item as WorkingBackwardsPostIt || null;
  }

  /**
   * Récupérer tous les post-its d'une analyse
   */
  async getPostItsByAnalysisId(analysisId: string): Promise<WorkingBackwardsPostIt[]> {
    console.log('🔄 Récupération post-its pour analyse:', analysisId);
    
    const command = new ScanCommand({
      TableName: this.postItTableName,
      FilterExpression: 'analysisId = :analysisId',
      ExpressionAttributeValues: {
        ':analysisId': analysisId
      }
    });

    try {
      const result = await this.docClient.send(command);
      const rawPostIts = result.Items || [];
      
      // Normaliser les post-its pour s'assurer que toutes les propriétés de stacking existent
      const normalizedPostIts: WorkingBackwardsPostIt[] = rawPostIts.map(item => ({
        ...item,
        stackChildren: item.stackChildren || [],
        stackOrder: item.stackOrder || 0,
        connectionsRight: item.connectionsRight || [],
        connectionsLeft: item.connectionsLeft || [],
        connections: item.connections || []
      })) as WorkingBackwardsPostIt[];
      
      console.log('✅ Post-its récupérés et normalisés:', normalizedPostIts.length);
      return normalizedPostIts;
    } catch (error) {
      console.error('❌ Erreur récupération post-its:', error);
      throw error;
    }
  }

  /**
   * Mettre à jour un post-it
   */
  async updatePostIt(request: UpdateWorkingBackwardsPostItRequest, userId?: string): Promise<WorkingBackwardsPostIt> {
    console.log('🔄 Mise à jour post-it - Début:', {
      id: request.id,
      userId,
      requestKeys: Object.keys(request),
      requestData: JSON.stringify(request, null, 2)
    });
    
    const now = new Date().toISOString();
    
    // Construire l'expression de mise à jour dynamiquement
    const setExpressions: string[] = [];
    const removeExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    console.log('📋 Construction des expressions de mise à jour...');

    if (request.content !== undefined) {
      setExpressions.push('content = :content');
      expressionAttributeValues[':content'] = request.content;
      console.log('  ✓ content:', request.content);
    }

    if (request.question !== undefined) {
      setExpressions.push('question = :question');
      expressionAttributeValues[':question'] = request.question;
      console.log('  ✓ question:', request.question);
    }

    if (request.votes !== undefined) {
      setExpressions.push('votes = :votes');
      expressionAttributeValues[':votes'] = request.votes;
      console.log('  ✓ votes:', request.votes);
    }

    if (request.position !== undefined) {
      setExpressions.push('#pos = :position');
      expressionAttributeNames['#pos'] = 'position';
      expressionAttributeValues[':position'] = request.position;
      console.log('  ✓ position:', JSON.stringify(request.position));
    }

    if (request.connections !== undefined) {
      setExpressions.push('connections = :connections');
      expressionAttributeValues[':connections'] = request.connections;
      console.log('  ✓ connections:', JSON.stringify(request.connections));
    }

    // Gestion spéciale pour stackParentId (peut être null ou undefined)
    if (request.stackParentId !== undefined) {
      if (request.stackParentId === null || request.stackParentId === undefined) {
        // Supprimer l'attribut stackParentId de l'item DynamoDB
        removeExpressions.push('stackParentId');
        console.log('  ✓ stackParentId: REMOVED (dépilage)');
      } else {
        setExpressions.push('stackParentId = :stackParentId');
        expressionAttributeValues[':stackParentId'] = request.stackParentId;
        console.log('  ✓ stackParentId:', request.stackParentId);
      }
    }

    if (request.stackChildren !== undefined) {
      setExpressions.push('stackChildren = :stackChildren');
      expressionAttributeValues[':stackChildren'] = request.stackChildren || [];
      console.log('  ✓ stackChildren:', JSON.stringify(request.stackChildren));
    }

    if (request.stackOrder !== undefined) {
      setExpressions.push('stackOrder = :stackOrder');
      expressionAttributeValues[':stackOrder'] = request.stackOrder || 0;
      console.log('  ✓ stackOrder:', request.stackOrder);
    }

    if (request.connectionsRight !== undefined) {
      setExpressions.push('connectionsRight = :connectionsRight');
      expressionAttributeValues[':connectionsRight'] = request.connectionsRight || [];
      console.log('  ✓ connectionsRight:', JSON.stringify(request.connectionsRight));
    }

    if (request.connectionsLeft !== undefined) {
      setExpressions.push('connectionsLeft = :connectionsLeft');
      expressionAttributeValues[':connectionsLeft'] = request.connectionsLeft || [];
      console.log('  ✓ connectionsLeft:', JSON.stringify(request.connectionsLeft));
    }

    // Toujours mettre à jour updatedAt et updatedBy
    setExpressions.push('updatedAt = :updatedAt');
    expressionAttributeValues[':updatedAt'] = now;
    console.log('  ✓ updatedAt:', now);

    if (userId) {
      setExpressions.push('updatedBy = :updatedBy');
      expressionAttributeValues[':updatedBy'] = userId;
      console.log('  ✓ updatedBy:', userId);
    }

    // Construire l'expression de mise à jour complète
    const updateExpressionParts: string[] = [];
    
    if (setExpressions.length > 0) {
      updateExpressionParts.push(`SET ${setExpressions.join(', ')}`);
    }
    
    if (removeExpressions.length > 0) {
      updateExpressionParts.push(`REMOVE ${removeExpressions.join(', ')}`);
    }
    
    const updateExpression = updateExpressionParts.join(' ');
    console.log('📤 Expression de mise à jour finale:', updateExpression);
    console.log('📤 Valeurs des attributs:', JSON.stringify(expressionAttributeValues, null, 2));

    const command = new UpdateCommand({
      TableName: this.postItTableName,
      Key: { id: request.id },
      UpdateExpression: updateExpression,
      ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0 ? expressionAttributeNames : undefined,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    });

    console.log('🚀 Envoi de la commande DynamoDB...');
    console.log('📋 Commande complète:', JSON.stringify({
      TableName: this.postItTableName,
      Key: { id: request.id },
      UpdateExpression: updateExpression,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: 'ALL_NEW'
    }, null, 2));

    try {
      const result = await this.docClient.send(command);
      console.log('✅ Post-it mis à jour avec succès:', request.id);
      console.log('📋 Résultat DynamoDB:', JSON.stringify(result.Attributes, null, 2));
      return result.Attributes as WorkingBackwardsPostIt;
    } catch (error) {
      console.error('❌ Erreur DynamoDB lors de la mise à jour post-it:', {
        postItId: request.id,
        tableName: this.postItTableName,
        updateExpression,
        expressionAttributeValues,
        error: error instanceof Error ? {
          name: error.name,
          message: error.message,
          stack: error.stack
        } : error
      });
      throw error;
    }
  }

  /**
   * Supprimer un post-it
   */
  async deletePostIt(id: string): Promise<void> {
    const command = new DeleteCommand({
      TableName: this.postItTableName,
      Key: { id }
    });

    await this.docClient.send(command);
  }

  /**
   * Supprimer tous les post-its d'une analyse
   */
  private async deleteAllPostItsByAnalysisId(analysisId: string): Promise<void> {
    const postIts = await this.getPostItsByAnalysisId(analysisId);
    
    for (const postIt of postIts) {
      await this.deletePostIt(postIt.id);
    }
  }

  /**
   * Voter pour un post-it (incrémenter le nombre de votes)
   */
  async voteForPostIt(id: string): Promise<WorkingBackwardsPostIt> {
    const command = new UpdateCommand({
      TableName: this.postItTableName,
      Key: { id },
      UpdateExpression: 'ADD votes :increment SET updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':increment': 1,
        ':updatedAt': new Date().toISOString()
      },
      ReturnValues: 'ALL_NEW'
    });

    const result = await this.docClient.send(command);
    return result.Attributes as WorkingBackwardsPostIt;
  }

  /**
   * Retirer un vote d'un post-it (décrémenter le nombre de votes)
   */
  async unvoteForPostIt(id: string): Promise<WorkingBackwardsPostIt> {
    const command = new UpdateCommand({
      TableName: this.postItTableName,
      Key: { id },
      UpdateExpression: 'ADD votes :decrement SET updatedAt = :updatedAt',
      ExpressionAttributeValues: {
        ':decrement': -1,
        ':updatedAt': new Date().toISOString()
      },
      ReturnValues: 'ALL_NEW'
    });

    const result = await this.docClient.send(command);
    return result.Attributes as WorkingBackwardsPostIt;
  }
}