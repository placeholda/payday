use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, MintTo, Token, TokenAccount, Transfer};

#[cfg(test)]
mod tests;

declare_id!("D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R");

pub const TOTAL_BASIS_POINTS: u32 = 10_000;
pub const SPLIT_CONFIG_SEED: &[u8] = b"split_config";
pub const MINT_AUTHORITY_SEED: &[u8] = b"mint_authority";

fn validate_bps(cash_out_bps: u16, savings_bps: u16, invest_bps: u16) -> Result<()> {
    let total_bps = (cash_out_bps as u32)
        .checked_add(savings_bps as u32)
        .and_then(|v| v.checked_add(invest_bps as u32))
        .ok_or(PaydayError::MathOverflow)?;
    require!(total_bps == TOTAL_BASIS_POINTS, PaydayError::InvalidBasisPoints);
    Ok(())
}

fn bps_amount(amount: u64, bps: u16) -> Result<u64> {
    u64::try_from(
        (amount as u128)
            .checked_mul(bps as u128)
            .ok_or(PaydayError::MathOverflow)?
            / (TOTAL_BASIS_POINTS as u128),
    )
    .map_err(|_| error!(PaydayError::MathOverflow))
}

#[program]
pub mod payday_protocol {
    use super::*;

    pub fn initialize_split_config(
        ctx: Context<InitializeSplitConfig>,
        cash_out_bps: u16,
        savings_bps: u16,
        invest_bps: u16,
        cash_out_destination: Pubkey,
        savings_destination: Pubkey,
        invest_destination: Pubkey,
    ) -> Result<()> {
        validate_bps(cash_out_bps, savings_bps, invest_bps)?;

        let split_config = &mut ctx.accounts.split_config;
        split_config.owner = ctx.accounts.owner.key();
        split_config.cash_out_bps = cash_out_bps;
        split_config.savings_bps = savings_bps;
        split_config.invest_bps = invest_bps;
        split_config.cash_out_destination = cash_out_destination;
        split_config.savings_destination = savings_destination;
        split_config.invest_destination = invest_destination;
        split_config.bump = ctx.bumps.split_config;

        Ok(())
    }

    pub fn execute_split(ctx: Context<ExecuteSplit>, amount: u64) -> Result<()> {
        require!(amount > 0, PaydayError::InvalidAmount);

        let split_config = &ctx.accounts.split_config;
        validate_bps(
            split_config.cash_out_bps,
            split_config.savings_bps,
            split_config.invest_bps,
        )?;

        let cash_out_amount = bps_amount(amount, split_config.cash_out_bps)?;
        let savings_amount = bps_amount(amount, split_config.savings_bps)?;

        let invest_amount = amount
            .checked_sub(cash_out_amount)
            .and_then(|v| v.checked_sub(savings_amount))
            .ok_or(PaydayError::MathOverflow)?;

        let settlement_amount = savings_amount
            .checked_add(invest_amount)
            .ok_or(PaydayError::MathOverflow)?;

        let token_program_id = ctx.accounts.token_program.key();

        if cash_out_amount > 0 {
            token::transfer(
                CpiContext::new(
                    token_program_id,
                    Transfer {
                        from: ctx.accounts.user_usdc_account.to_account_info(),
                        to: ctx.accounts.cash_out_token_account.to_account_info(),
                        authority: ctx.accounts.owner.to_account_info(),
                    },
                ),
                cash_out_amount,
            )?;
        }

        if settlement_amount > 0 {
            token::transfer(
                CpiContext::new(
                    token_program_id,
                    Transfer {
                        from: ctx.accounts.user_usdc_account.to_account_info(),
                        to: ctx.accounts.settlement_usdc_account.to_account_info(),
                        authority: ctx.accounts.owner.to_account_info(),
                    },
                ),
                settlement_amount,
            )?;
        }

        let mint_authority_bump = ctx.bumps.mint_authority;
        let mint_signer_seeds: &[&[&[u8]]] = &[&[MINT_AUTHORITY_SEED, &[mint_authority_bump]]];

        if savings_amount > 0 {
            token::mint_to(
                CpiContext::new_with_signer(
                    token_program_id,
                    MintTo {
                        mint: ctx.accounts.mtbill_mint.to_account_info(),
                        to: ctx.accounts.savings_token_account.to_account_info(),
                        authority: ctx.accounts.mint_authority.to_account_info(),
                    },
                    mint_signer_seeds,
                ),
                savings_amount,
            )?;
        }

        if invest_amount > 0 {
            token::mint_to(
                CpiContext::new_with_signer(
                    token_program_id,
                    MintTo {
                        mint: ctx.accounts.mspy_mint.to_account_info(),
                        to: ctx.accounts.invest_token_account.to_account_info(),
                        authority: ctx.accounts.mint_authority.to_account_info(),
                    },
                    mint_signer_seeds,
                ),
                invest_amount,
            )?;
        }

        emit!(SplitExecuted {
            owner: ctx.accounts.owner.key(),
            total_amount: amount,
            cash_out_amount,
            savings_amount,
            invest_amount,
            cash_out_destination: ctx.accounts.cash_out_token_account.key(),
            savings_destination: ctx.accounts.savings_token_account.key(),
            invest_destination: ctx.accounts.invest_token_account.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeSplitConfig<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        init,
        payer = owner,
        space = 8 + SplitConfig::INIT_SPACE,
        seeds = [SPLIT_CONFIG_SEED, owner.key().as_ref()],
        bump,
    )]
    pub split_config: Account<'info, SplitConfig>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ExecuteSplit<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    #[account(
        seeds = [SPLIT_CONFIG_SEED, owner.key().as_ref()],
        bump = split_config.bump,
        has_one = owner @ PaydayError::Unauthorized,
    )]
    pub split_config: Box<Account<'info, SplitConfig>>,
    #[account(
        mut,
        constraint = user_usdc_account.owner == owner.key() @ PaydayError::Unauthorized,
    )]
    pub user_usdc_account: Box<Account<'info, TokenAccount>>,
    #[account(
        mut,
        dup,
        constraint = cash_out_token_account.key() == split_config.cash_out_destination @ PaydayError::InvalidDestination,
        constraint = cash_out_token_account.mint == user_usdc_account.mint @ PaydayError::InvalidDestination,
    )]
    pub cash_out_token_account: Box<Account<'info, TokenAccount>>,
    #[account(
        mut,
        dup,
        constraint = settlement_usdc_account.mint == user_usdc_account.mint @ PaydayError::InvalidDestination,
        constraint = settlement_usdc_account.key() != user_usdc_account.key() @ PaydayError::InvalidDestination,
    )]
    pub settlement_usdc_account: Box<Account<'info, TokenAccount>>,
    #[account(mut)]
    pub mtbill_mint: Box<Account<'info, Mint>>,
    #[account(
        mut,
        constraint = savings_token_account.key() == split_config.savings_destination @ PaydayError::InvalidDestination,
        constraint = savings_token_account.mint == mtbill_mint.key() @ PaydayError::InvalidDestination,
    )]
    pub savings_token_account: Box<Account<'info, TokenAccount>>,
    #[account(mut)]
    pub mspy_mint: Box<Account<'info, Mint>>,
    #[account(
        mut,
        constraint = invest_token_account.key() == split_config.invest_destination @ PaydayError::InvalidDestination,
        constraint = invest_token_account.mint == mspy_mint.key() @ PaydayError::InvalidDestination,
    )]
    pub invest_token_account: Box<Account<'info, TokenAccount>>,
    /// CHECK: PDA authority that signs SPL mint_to CPIs for devnet mTBILL and mSPY.
    #[account(
        seeds = [MINT_AUTHORITY_SEED],
        bump,
    )]
    pub mint_authority: UncheckedAccount<'info>,
    pub token_program: Program<'info, Token>,
}

#[account]
#[derive(InitSpace)]
pub struct SplitConfig {
    pub owner: Pubkey,
    pub cash_out_bps: u16,
    pub savings_bps: u16,
    pub invest_bps: u16,
    pub cash_out_destination: Pubkey,
    pub savings_destination: Pubkey,
    pub invest_destination: Pubkey,
    pub bump: u8,
}

#[event]
pub struct SplitExecuted {
    pub owner: Pubkey,
    pub total_amount: u64,
    pub cash_out_amount: u64,
    pub savings_amount: u64,
    pub invest_amount: u64,
    pub cash_out_destination: Pubkey,
    pub savings_destination: Pubkey,
    pub invest_destination: Pubkey,
    pub timestamp: i64,
}

#[error_code]
pub enum PaydayError {
    #[msg("Split basis points must sum to exactly 10,000")]
    InvalidBasisPoints,
    #[msg("Split amount must be greater than zero")]
    InvalidAmount,
    #[msg("Unauthorized caller for this split config")]
    Unauthorized,
    #[msg("Destination token account does not match split config")]
    InvalidDestination,
    #[msg("Arithmetic overflow while computing split amounts")]
    MathOverflow,
}
