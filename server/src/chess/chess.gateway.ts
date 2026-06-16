import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChessService } from './chess.service';
import {
  CreateGamePayload,
  GameState,
  JoinGamePayload,
  MovePayload,
} from './types';

@WebSocketGateway({ cors: { origin: true, credentials: true } })
export class ChessGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly chessService: ChessService) {}

  handleConnection(client: Socket) {
    client.emit('connected', { socketId: client.id });
  }

  handleDisconnect(client: Socket) {
    const affected = this.chessService.removePlayer(client.id);
    for (const game of affected) {
      this.server.to(`game:${game.id}`).emit('gameUpdate', game);
      this.server.to(`game:${game.id}`).emit('gameOver', game);
    }
  }

  @SubscribeMessage('createGame')
  handleCreateGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: CreateGamePayload,
  ) {
    const name = payload.playerName?.trim() || 'Player 1';
    const game = this.chessService.createGame({ playerName: name }, client.id);
    client.join(`game:${game.id}`);
    client.emit('gameCreated', game);
  }

  @SubscribeMessage('joinGame')
  handleJoinGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinGamePayload,
  ) {
    const name = payload.playerName?.trim() || 'Player 2';
    const result = this.chessService.joinGame(
      { gameId: payload.gameId, playerName: name },
      client.id,
    );

    if (!result.success || !result.game) {
      client.emit('error', { message: result.error });
      return;
    }

    client.join(`game:${result.game.id}`);
    this.server.to(`game:${result.game.id}`).emit('gameUpdate', result.game);
    this.server.to(`game:${result.game.id}`).emit('gameStarted', result.game);
  }

  @SubscribeMessage('makeMove')
  handleMakeMove(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: MovePayload,
  ) {
    const result = this.chessService.makeMove(payload, client.id);

    if (!result.success || !result.game) {
      client.emit('error', { message: result.error });
      return;
    }

    this.server.to(`game:${result.game.id}`).emit('moveMade', {
      game: result.game,
      moveSan: result.moveSan,
    });
    this.server.to(`game:${result.game.id}`).emit('gameUpdate', result.game);

    if (result.game.status === 'finished') {
      this.server.to(`game:${result.game.id}`).emit('gameOver', result.game);
    }
  }

  @SubscribeMessage('leaveGame')
  handleLeaveGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string },
  ) {
    const result = this.chessService.leaveGame(payload.gameId, client.id);
    if (!result.success) {
      client.emit('error', { message: result.error });
      return;
    }

    client.leave(`game:${payload.gameId}`);

    if (result.game?.status === 'finished') {
      this.server.to(`game:${result.game.id}`).emit('gameUpdate', result.game);
      this.server.to(`game:${result.game.id}`).emit('gameOver', result.game);
    }
  }

  @SubscribeMessage('getGame')
  handleGetGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string },
  ) {
    const game = this.chessService.getGame(payload.gameId);
    if (!game) {
      client.emit('error', { message: 'Game not found' });
      return;
    }
    client.emit('gameUpdate', game);
  }
}
