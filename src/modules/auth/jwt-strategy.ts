import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.SUPABASE_JWT_SECRET || process.env.JWT_SECRET || 'SECRET_QIFAYA',
    });
  }

  async validate(payload: any) {
    // Supabase JWT payload contains 'sub' as user ID
    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role, // Supabase can include role in metadata or as a claim
    };
  }
}