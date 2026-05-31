import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class UsersService {
  constructor(private supabase: SupabaseService) {}

  async findOne(id: string) {
    const { data, error } = await this.supabase.client
      .from('User')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new InternalServerErrorException(error.message);
    }
    return data;
  }

  async create(user: any, authHeader?: string) {
    let client = this.supabase.client;
    
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      client = createClient(process.env.SUPABASE_URL || '', process.env.SUPABASE_KEY || '', {
        global: { headers: { Authorization: `Bearer ${token}` } }
      });
    }

    const { data, error } = await client
      .from('User')
      .insert(user)
      .select()
      .single();

    if (error) throw new InternalServerErrorException(error.message);
    return data;
  }

  async register(email: string, password: string, name: string) {
    const { data: authData, error: authError } = await this.supabase.client.auth.signUp({
      email,
      password,
      options: { data: { name } }
    });

    if (authError) throw new InternalServerErrorException(authError.message);

    if (authData.user) {
      const userPayload = {
        id: authData.user.id,
        email: authData.user.email,
        name: name,
        role: 'investor',
        createdAt: new Date().toISOString()
      };
      
      let client = this.supabase.client;
      if (authData.session?.access_token) {
        client = createClient(process.env.SUPABASE_URL || '', process.env.SUPABASE_KEY || '', {
          global: { headers: { Authorization: `Bearer ${authData.session.access_token}` } }
        });
      }

      const { error: dbError } = await client
        .from('User')
        .insert(userPayload);
        
      if (dbError) {
        console.error('Failed to insert user into DB during registration:', dbError.message);
        // We don't throw here to avoid failing the signup entirely,
        // but typically you would want to handle this.
      }
    }

    return { user: authData.user, session: authData.session };
  }
}

