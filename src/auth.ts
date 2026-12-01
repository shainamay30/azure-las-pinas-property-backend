import { BadRequestException, Body, CanActivate, Controller, createParamDecorator, ExecutionContext, ForbiddenException, HttpCode, Injectable, Post, ServiceUnavailableException, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hash } from 'bcryptjs';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { QueryFailedError, Repository } from 'typeorm';
import { GoogleLoginDto, LoginDto, RegisterDto } from './dto';
import { Role, User } from './entities';

export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): User =>
  context.switchToHttp().getRequest<{ user: User }>().user,
);

export function accountRole(user: User): Role.Admin | Role.Seeker {
  // Existing databases may still contain Agent accounts. They have seeker access.
  return user.userRole === Role.Admin ? Role.Admin : Role.Seeker;
}

export function publicUser(user: User) {
  const { userId, email, fullName } = user;
  return { userId, email, fullName, userRole: accountRole(user) };
}

export async function passwordHash(password: string) {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new BadRequestException('Password must fit within 72 UTF-8 bytes.');
  }
  return hash(password, 12);
}

@Injectable()
export class AuthService {
  private readonly google = new OAuth2Client();

  constructor(@InjectRepository(User) private readonly users: Repository<User>, private readonly jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const user = this.users.create({
      fullName: dto.fullName, email: dto.email.toLowerCase(),
      passwordHash: await passwordHash(dto.password), userRole: Role.Seeker,
    });
    return publicUser(await this.users.save(user));
  }

  async login(dto: LoginDto) {
    const user = await this.users.createQueryBuilder('user')
      .addSelect('user.passwordHash').where('user.email = :email', { email: dto.email.toLowerCase() }).getOne();
    const fallbackHash = '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';
    const matches = await compare(dto.password, user?.passwordHash ?? fallbackHash);
    if (!user?.passwordHash || !matches || Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    return this.issueToken(user);
  }

  async googleLogin(dto: GoogleLoginDto) {
    const audience = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!audience) throw new ServiceUnavailableException('Google Sign-In has not been configured.');
    let profile: TokenPayload | undefined;
    try {
      profile = (await this.google.verifyIdToken({ idToken: dto.idToken, audience })).getPayload();
    } catch {
      throw new UnauthorizedException('Google ID token is invalid or expired.');
    }
    if (!profile?.sub || !profile.email || !profile.email_verified) {
      throw new UnauthorizedException('Google account must supply a verified email.');
    }
    const googleSubject = profile.sub;
    const existing = await this.users.findOneBy({ googleSubject });
    if (existing) return this.issueToken(existing);
    try {
      const user = await this.users.save(this.users.create({
        fullName: (profile.name?.trim() || 'Google user').slice(0, 120),
        email: profile.email.toLowerCase(), googleSubject, userRole: Role.Seeker,
      }));
      return this.issueToken(user);
    } catch (error) {
      if (!(error instanceof QueryFailedError) || error.driverError.code !== 'ER_DUP_ENTRY') throw error;
      const concurrentAccount = await this.users.findOneBy({ googleSubject });
      if (concurrentAccount) return this.issueToken(concurrentAccount);
      throw error;
    }
  }

  private async issueToken(user: User) {
    return {
      accessToken: await this.jwt.signAsync({ sub: user.userId, role: accountRole(user) }),
      tokenType: 'Bearer', expiresIn: 3600, user: publicUser(user),
    };
  }
}

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector, private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>('public', targets)) return true;
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string }; user?: User }>();
    const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('A valid bearer token is required.');
    let payload: { sub: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Token is invalid or expired.');
    }
    if (!Number.isSafeInteger(payload.sub) || payload.sub < 1) throw new UnauthorizedException('Token subject is invalid.');
    const user = await this.users.findOneBy({ userId: payload.sub });
    if (!user) throw new UnauthorizedException('Account is unavailable.');
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', targets);
    if (roles && !roles.includes(accountRole(user))) throw new ForbiddenException('Role cannot access this resource.');
    request.user = user;
    return true;
  }
}

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Post('users') @Throttle({ default: { limit: 10, ttl: 60000 } })
  register(@Body() dto: RegisterDto) { return this.auth.register(dto); }

  @Public() @Post('auth/login') @HttpCode(200) @Throttle({ default: { limit: 10, ttl: 60000 } })
  login(@Body() dto: LoginDto) { return this.auth.login(dto); }

  @Public() @Post('auth/google') @HttpCode(200) @Throttle({ default: { limit: 10, ttl: 60000 } })
  googleLogin(@Body() dto: GoogleLoginDto) { return this.auth.googleLogin(dto); }
}
