import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../../supabase/supabase.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ResendDto } from './dto/resend.dto';
import { LoginGoogleDto } from './dto/login-google.dto';

@Injectable()
export class AuthService {
  constructor(
    private supabaseService: SupabaseService,
  ) { }

  async register(dto: RegisterDto) {
    const supabase = this.supabaseService.getClient();

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: dto.email,
      password: dto.password,
      email_confirm: true,
      user_metadata: {
        full_name: dto.name,
      }
    });

    if (authError) {
      throw new BadRequestException(authError.message);
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({
        username: dto.username || dto.email.split('@')[0],
        full_name: dto.name,
        role: 'user',
      })
      .eq('id', authData.user.id);

    if (profileError) {
      console.warn('Profile sync warning:', profileError.message);
    }

    return {
      success: true,
      message: 'Registration successful',
      user: authData.user,
    };
  }

  async login(dto: LoginDto) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: dto.email,
      password: dto.password,
    });

    if (error) {
      throw new UnauthorizedException(error.message);
    }

    return {
      success: true,
      message: 'Login successful',
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: data.user,
    };
  }

  async loginGoogle(dto: LoginGoogleDto) {
    // Note: Suapbase Google Login is typically handled on frontend.
    // If backend proxy is needed, we'd traditionally use signInWithIdToken or similar.
    // Here we provide a general response or logic for it.
    return {
      success: true,
      message: 'Google login should be initiated from the frontend using Supabase Auth SDK.',
      instructions: 'Use supabase.auth.signInWithOAuth({ provider: "google" })'
    };
  }

  async refreshToken(dto: RefreshTokenDto) {
    const supabase = this.supabaseService.getClient();
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: dto.refresh_token,
    });

    if (error) {
      throw new UnauthorizedException(error.message);
    }

    return {
      success: true,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    };
  }

  async resendVerificationEmail(dto: ResendDto) {
    const supabase = this.supabaseService.getClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: dto.email,
    });

    if (error) {
      throw new BadRequestException(error.message);
    }

    return { success: true, message: 'Verification email resent' };
  }

  async forgotPassword(email: string) {
    const supabase = this.supabaseService.getClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
      throw new BadRequestException(error.message);
    }

    return { success: true, message: 'Password reset email sent' };
  }

  async resetPassword(password: string, accessToken: string) {
    const supabase = this.supabaseService.getClient(accessToken);
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      throw new BadRequestException(error.message);
    }

    return { success: true, message: 'Password updated successfully' };
  }
}
