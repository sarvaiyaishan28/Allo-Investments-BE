"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const supabase_service_1 = require("../supabase/supabase.service");
const supabase_js_1 = require("@supabase/supabase-js");
let UsersService = class UsersService {
    supabase;
    constructor(supabase) {
        this.supabase = supabase;
    }
    async findOne(id) {
        const { data, error } = await this.supabase.client
            .from('User')
            .select('*')
            .eq('id', id)
            .single();
        if (error) {
            if (error.code === 'PGRST116')
                return null;
            throw new common_1.InternalServerErrorException(error.message);
        }
        return data;
    }
    async create(user, authHeader) {
        let client = this.supabase.client;
        if (authHeader) {
            const token = authHeader.replace('Bearer ', '');
            client = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_KEY || '', {
                global: { headers: { Authorization: `Bearer ${token}` } }
            });
        }
        const { data, error } = await client
            .from('User')
            .insert(user)
            .select()
            .single();
        if (error)
            throw new common_1.InternalServerErrorException(error.message);
        return data;
    }
    async register(email, password, name) {
        const { data: authData, error: authError } = await this.supabase.client.auth.signUp({
            email,
            password,
            options: { data: { name } }
        });
        if (authError)
            throw new common_1.InternalServerErrorException(authError.message);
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
                client = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL || '', process.env.SUPABASE_KEY || '', {
                    global: { headers: { Authorization: `Bearer ${authData.session.access_token}` } }
                });
            }
            const { error: dbError } = await client
                .from('User')
                .insert(userPayload);
            if (dbError) {
                console.error('Failed to insert user into DB during registration:', dbError.message);
            }
        }
        return { user: authData.user, session: authData.session };
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [supabase_service_1.SupabaseService])
], UsersService);
//# sourceMappingURL=users.service.js.map