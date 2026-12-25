import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  phone?: string;
  email: string;
  password?: string;
  socialAuth?: {
    googleId?: string;
    facebookId?: string;
    linkedinId?: string;
  };
  profilePhoto?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  deletionToken?: string;
  deletionTokenExpires?: Date;
  refreshToken?: string;
  certificateSentCount: number;
  certificatePaid?: boolean;
  certificatePaidAt?: Date | null;
  certificatePaidNote?: string | null;
  empoweringPaid?: boolean;
  empoweringPaidAt?: Date | null;
  empoweringPaidNote?: string | null;
  domaine?: number | null;
  speciality?: number | null;
  domainCode?: string | null;
  specialtyId?: string | null;
  catalogVersion?: string | null;
  hasGuideShown?: boolean;
  guideSituation?: 'student' | 'graduate' | 'career_change' | 'junior' | 'senior' | null;
  guideObjective?: 'internship' | 'job' | 'soft_skills' | 'career_change' | null;
  guideChallenge?: 'self_knowledge' | 'confidence' | 'communication' | 'interview' | null;
  guideTimeInvestment?: '10min' | '30min' | '1h' | null;
  payment?: {
    subscriptionType?: 'free' | 'premium';
    subscriptionStatus?: 'active' | 'expired' | 'cancelled' | 'trial';
    subscriptionStartDate?: Date;
    subscriptionEndDate?: Date;
    totalSpent?: number;
    lastPaymentDate?: Date;
    lastPaymentAmount?: number;
    paymentMethod?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  firstName: {
    type: String,
    required: true,
    trim: true,
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
  },
  phone: {
    type: String,
    required: false,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function (v: string) {
        return /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(v);
      },
      message: (props: any) => `${props.value} is not a valid email address!`
    }
  },
  password: {
    type: String,
    minlength: [8, 'Password must be at least 8 characters long'],
  },
  socialAuth: {
    googleId: {
      type: String,
    },
    facebookId: {
      type: String,
    },
    linkedinId: {
      type: String,
    },
  },
  profilePhoto: {
    type: String,
  },
  resetPasswordToken: {
    type: String,
  },
  resetPasswordExpires: {
    type: Date,
  },
  deletionToken: {
    type: String,
  },
  deletionTokenExpires: {
    type: Date,
  },
  refreshToken: {
    type: String,
  },
  certificateSentCount: {
    type: Number,
    default: 0,
  },
  certificatePaid: {
    type: Boolean,
    default: false,
  },
  certificatePaidAt: {
    type: Date,
    default: null,
  },
  certificatePaidNote: {
    type: String,
    default: null,
  },
  empoweringPaid: {
    type: Boolean,
    default: false,
  },
  empoweringPaidAt: {
    type: Date,
    default: null,
  },
  empoweringPaidNote: {
    type: String,
    default: null,
  },
  domaine: {
    type: Number,
    default: null,
  },
  speciality: {
    type: Number,
    default: null,
  },
  domainCode: {
    type: String,
    default: null,
  },
  specialtyId: {
    type: String,
    default: null,
  },
  catalogVersion: {
    type: String,
    default: null,
  },
  hasGuideShown: {
    type: Boolean,
    default: false,
  },
  guideSituation: { type: String, default: null },
  guideObjective: { type: String, default: null },
  guideChallenge: { type: String, default: null },
  guideTimeInvestment: { type: String, default: null },
  payment: {
    subscriptionType: {
      type: String,
      enum: ['free', 'premium'],
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
      enum: ['active', 'expired', 'cancelled', 'trial'],
      default: 'active',
    },
    subscriptionStartDate: {
      type: Date,
    },
    subscriptionEndDate: {
      type: Date,
    },
    totalSpent: {
      type: Number,
      default: 0,
    },
    lastPaymentDate: {
      type: Date,
    },
    lastPaymentAmount: {
      type: Number,
    },
    paymentMethod: {
      type: String,
    },
  },
}, { timestamps: true });

// Create sparse indexes to allow multiple null values
userSchema.index({ phone: 1 }, { sparse: true, unique: true });
userSchema.index({ 'socialAuth.googleId': 1 }, { sparse: true, unique: true });
userSchema.index({ 'socialAuth.facebookId': 1 }, { sparse: true, unique: true });
userSchema.index({ 'socialAuth.linkedinId': 1 }, { sparse: true, unique: true });

// Prevent model recompilation in development
const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', userSchema);

export default User;
