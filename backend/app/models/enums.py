"""Domain enumerations matching PostgreSQL enum types in 001_extensions_and_enums.sql."""

from enum import Enum


class UserRole(str, Enum):
    MEMBER = "member"
    HOSPITAL_STAFF = "hospital_staff"
    HOSPITAL_ADMIN = "hospital_admin"
    PLATFORM_ADMIN = "platform_admin"


class HospitalStaffRole(str, Enum):
    HOSPITAL_ADMIN = "hospital_admin"
    VERIFICATION_OFFICER = "verification_officer"
    DONATION_DESK = "donation_desk"


class StaffApprovalStatus(str, Enum):
    INVITED = "invited"
    PENDING_APPROVAL = "pending_approval"
    APPROVED = "approved"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class InvitationStatus(str, Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    EXPIRED = "expired"
    REVOKED = "revoked"


class BloodGroup(str, Enum):
    A_POS = "A+"
    A_NEG = "A-"
    B_POS = "B+"
    B_NEG = "B-"
    O_POS = "O+"
    O_NEG = "O-"
    AB_POS = "AB+"
    AB_NEG = "AB-"
