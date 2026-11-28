#[cfg(test)]
mod tests {
    use crate::{
        ID as PROGRAM_ID, MINT_AUTHORITY_SEED, SPLIT_CONFIG_SEED, SplitConfig, SplitExecuted,
    };
    use anchor_lang::{
        AccountDeserialize, AnchorDeserialize, Discriminator, InstructionData, system_program,
    };
    use anchor_spl::token::{
        ID as TOKEN_PROGRAM_ID,
        spl_token::state::{Account as SplTokenAccount, AccountState, Mint as SplMint},
    };
    use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};
    use litesvm::LiteSVM;
    use solana_sdk::{
        account::Account,
        instruction::{AccountMeta, Instruction, InstructionError},
        program_option::COption,
        program_pack::Pack,
        pubkey::Pubkey,
        signature::Keypair,
        signer::Signer,
        transaction::{Transaction, TransactionError},
    };

    const ERROR_INVALID_BASIS_POINTS: u32 = 6000;
    const ERROR_INVALID_AMOUNT: u32 = 6001;
    const ERROR_INVALID_DESTINATION: u32 = 6003;
    const ERROR_ANCHOR_CONSTRAINT_SEEDS: u32 = 2006;

    fn assert_custom_error(
        result: Result<litesvm::types::TransactionMetadata, litesvm::types::FailedTransactionMetadata>,
        expected_code: u32,
    ) {
        let err = result.expect_err("transaction should fail").err;
        assert_eq!(
            err,
            TransactionError::InstructionError(0, InstructionError::Custom(expected_code)),
            "expected Anchor custom error code {expected_code}, got {err:?}"
        );
    }

    const LAMPORTS_PER_SOL: u64 = 1_000_000_000;
    const USDC_DECIMALS: u8 = 6;
    const SALARY_400_USDC: u64 = 400_000_000;

    fn get_split_config_pda(owner: &Pubkey) -> (Pubkey, u8) {
        Pubkey::find_program_address(&[SPLIT_CONFIG_SEED, owner.as_ref()], &PROGRAM_ID)
    }

    fn get_mint_authority_pda() -> (Pubkey, u8) {
        Pubkey::find_program_address(&[MINT_AUTHORITY_SEED], &PROGRAM_ID)
    }

    fn set_spl_mint(svm: &mut LiteSVM, mint: &Pubkey, mint_authority: &Pubkey, decimals: u8) {
        let mut data = vec![0u8; SplMint::LEN];
        let state = SplMint {
            mint_authority: COption::Some(*mint_authority),
            supply: 0,
            decimals,
            is_initialized: true,
            freeze_authority: COption::None,
        };
        SplMint::pack(state, &mut data).unwrap();
        let lamports = svm.minimum_balance_for_rent_exemption(SplMint::LEN);
        svm.set_account(
            *mint,
            Account {
                lamports,
                data,
                owner: TOKEN_PROGRAM_ID,
                executable: false,
                rent_epoch: 0,
            },
        )
        .unwrap();
    }

    fn set_spl_token_account(
        svm: &mut LiteSVM,
        account: &Pubkey,
        mint: &Pubkey,
        owner: &Pubkey,
        amount: u64,
    ) {
        let mut data = vec![0u8; SplTokenAccount::LEN];
        let state = SplTokenAccount {
            mint: *mint,
            owner: *owner,
            amount,
            delegate: COption::None,
            state: AccountState::Initialized,
            is_native: COption::None,
            delegated_amount: 0,
            close_authority: COption::None,
        };
        SplTokenAccount::pack(state, &mut data).unwrap();
        let lamports = svm.minimum_balance_for_rent_exemption(SplTokenAccount::LEN);
        svm.set_account(
            *account,
            Account {
                lamports,
                data,
                owner: TOKEN_PROGRAM_ID,
                executable: false,
                rent_epoch: 0,
            },
        )
        .unwrap();
    }

    fn read_token_amount(svm: &LiteSVM, account: &Pubkey) -> u64 {
        let acc = svm.get_account(account).expect("token account should exist");
        SplTokenAccount::unpack(&acc.data).unwrap().amount
    }

    fn create_initialize_split_config_ix(
        owner: &Pubkey,
        split_config: &Pubkey,
        cash_out_bps: u16,
        savings_bps: u16,
        invest_bps: u16,
        cash_out_destination: Pubkey,
        savings_destination: Pubkey,
        invest_destination: Pubkey,
    ) -> Instruction {
        let data = crate::instruction::InitializeSplitConfig {
            cash_out_bps,
            savings_bps,
            invest_bps,
            cash_out_destination,
            savings_destination,
            invest_destination,
        }
        .data();

        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new(*owner, true),
                AccountMeta::new(*split_config, false),
                AccountMeta::new_readonly(system_program::ID, false),
            ],
            data,
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn create_execute_split_ix(
        owner: &Pubkey,
        split_config: &Pubkey,
        user_usdc_account: &Pubkey,
        cash_out_token_account: &Pubkey,
        settlement_usdc_account: &Pubkey,
        mtbill_mint: &Pubkey,
        savings_token_account: &Pubkey,
        mspy_mint: &Pubkey,
        invest_token_account: &Pubkey,
        mint_authority: &Pubkey,
        amount: u64,
    ) -> Instruction {
        let data = crate::instruction::ExecuteSplit { amount }.data();

        Instruction {
            program_id: PROGRAM_ID,
            accounts: vec![
                AccountMeta::new(*owner, true),
                AccountMeta::new_readonly(*split_config, false),
                AccountMeta::new(*user_usdc_account, false),
                AccountMeta::new(*cash_out_token_account, false),
                AccountMeta::new(*settlement_usdc_account, false),
                AccountMeta::new(*mtbill_mint, false),
                AccountMeta::new(*savings_token_account, false),
                AccountMeta::new(*mspy_mint, false),
                AccountMeta::new(*invest_token_account, false),
                AccountMeta::new_readonly(*mint_authority, false),
                AccountMeta::new_readonly(TOKEN_PROGRAM_ID, false),
            ],
            data,
        }
    }

    struct SplitFixture {
        svm: LiteSVM,
        owner: Keypair,
        split_config_pda: Pubkey,
        mint_authority_pda: Pubkey,
        usdc_mint: Pubkey,
        mtbill_mint: Pubkey,
        mspy_mint: Pubkey,
        user_usdc_account: Pubkey,
        cash_out_token_account: Pubkey,
        settlement_usdc_account: Pubkey,
        savings_token_account: Pubkey,
        invest_token_account: Pubkey,
    }

    fn setup_split_fixture(initial_usdc: u64) -> SplitFixture {
        let mut svm = LiteSVM::new();
        let program_bytes = include_bytes!("../../../target/deploy/payday_protocol.so");
        svm.add_program(PROGRAM_ID, program_bytes).unwrap();

        let owner = Keypair::new();
        svm.airdrop(&owner.pubkey(), 10 * LAMPORTS_PER_SOL).unwrap();

        let (split_config_pda, _) = get_split_config_pda(&owner.pubkey());
        let (mint_authority_pda, _) = get_mint_authority_pda();

        let usdc_mint = Pubkey::new_unique();
        let mtbill_mint = Pubkey::new_unique();
        let mspy_mint = Pubkey::new_unique();

        let faucet_authority = Pubkey::new_unique();
        set_spl_mint(&mut svm, &usdc_mint, &faucet_authority, USDC_DECIMALS);
        set_spl_mint(&mut svm, &mtbill_mint, &mint_authority_pda, USDC_DECIMALS);
        set_spl_mint(&mut svm, &mspy_mint, &mint_authority_pda, USDC_DECIMALS);

        let user_usdc_account = Pubkey::new_unique();
        let cash_out_token_account = Pubkey::new_unique();
        let settlement_usdc_account = Pubkey::new_unique();
        let savings_token_account = Pubkey::new_unique();
        let invest_token_account = Pubkey::new_unique();

        let offramp_owner = Pubkey::new_unique();
        let settlement_owner = Pubkey::new_unique();

        set_spl_token_account(&mut svm, &user_usdc_account, &usdc_mint, &owner.pubkey(), initial_usdc);
        set_spl_token_account(&mut svm, &cash_out_token_account, &usdc_mint, &offramp_owner, 0);
        set_spl_token_account(&mut svm, &settlement_usdc_account, &usdc_mint, &settlement_owner, 0);
        set_spl_token_account(&mut svm, &savings_token_account, &mtbill_mint, &owner.pubkey(), 0);
        set_spl_token_account(&mut svm, &invest_token_account, &mspy_mint, &owner.pubkey(), 0);

        let init_ix = create_initialize_split_config_ix(
            &owner.pubkey(),
            &split_config_pda,
            7_000,
            2_000,
            1_000,
            cash_out_token_account,
            savings_token_account,
            invest_token_account,
        );
        let blockhash = svm.latest_blockhash();
        let init_tx =
            Transaction::new_signed_with_payer(&[init_ix], Some(&owner.pubkey()), &[&owner], blockhash);
        svm.send_transaction(init_tx).unwrap();

        SplitFixture {
            svm,
            owner,
            split_config_pda,
            mint_authority_pda,
            usdc_mint,
            mtbill_mint,
            mspy_mint,
            user_usdc_account,
            cash_out_token_account,
            settlement_usdc_account,
            savings_token_account,
            invest_token_account,
        }
    }

    #[test]
    fn test_initialize_split_config_stores_bps_and_destinations() {
        let mut svm = LiteSVM::new();
        let program_bytes = include_bytes!("../../../target/deploy/payday_protocol.so");
        svm.add_program(PROGRAM_ID, program_bytes).unwrap();

        let owner = Keypair::new();
        svm.airdrop(&owner.pubkey(), 10 * LAMPORTS_PER_SOL).unwrap();

        let (split_config_pda, expected_bump) = get_split_config_pda(&owner.pubkey());
        let cash_out_dest = Pubkey::new_unique();
        let savings_dest = Pubkey::new_unique();
        let invest_dest = Pubkey::new_unique();

        let ix = create_initialize_split_config_ix(
            &owner.pubkey(),
            &split_config_pda,
            7_000,
            2_000,
            1_000,
            cash_out_dest,
            savings_dest,
            invest_dest,
        );

        let blockhash = svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(&[ix], Some(&owner.pubkey()), &[&owner], blockhash);
        let result = svm.send_transaction(tx);
        assert!(result.is_ok(), "initialize_split_config should succeed: {result:?}");

        let account = svm.get_account(&split_config_pda).expect("split_config account should exist");
        let mut data_slice: &[u8] = &account.data;
        let config = SplitConfig::try_deserialize(&mut data_slice).expect("valid SplitConfig");

        assert_eq!(config.owner, owner.pubkey());
        assert_eq!(config.cash_out_bps, 7_000);
        assert_eq!(config.savings_bps, 2_000);
        assert_eq!(config.invest_bps, 1_000);
        assert_eq!(config.cash_out_destination, cash_out_dest);
        assert_eq!(config.savings_destination, savings_dest);
        assert_eq!(config.invest_destination, invest_dest);
        assert_eq!(config.bump, expected_bump);
    }

    #[test]
    fn test_initialize_split_config_rejects_invalid_bps_sum() {
        let mut svm = LiteSVM::new();
        let program_bytes = include_bytes!("../../../target/deploy/payday_protocol.so");
        svm.add_program(PROGRAM_ID, program_bytes).unwrap();

        let owner = Keypair::new();
        svm.airdrop(&owner.pubkey(), 10 * LAMPORTS_PER_SOL).unwrap();
        let (split_config_pda, _) = get_split_config_pda(&owner.pubkey());

        let ix = create_initialize_split_config_ix(
            &owner.pubkey(),
            &split_config_pda,
            7_000,
            2_000,
            500, // sums to 9,500 != 10,000
            Pubkey::new_unique(),
            Pubkey::new_unique(),
            Pubkey::new_unique(),
        );

        let blockhash = svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(&[ix], Some(&owner.pubkey()), &[&owner], blockhash);
        let result = svm.send_transaction(tx);
        assert_custom_error(result, ERROR_INVALID_BASIS_POINTS);
    }

    #[test]
    fn test_execute_split_distributes_400_usdc_atomically_and_emits_event() {
        let mut f = setup_split_fixture(SALARY_400_USDC);

        let ix = create_execute_split_ix(
            &f.owner.pubkey(),
            &f.split_config_pda,
            &f.user_usdc_account,
            &f.cash_out_token_account,
            &f.settlement_usdc_account,
            &f.mtbill_mint,
            &f.savings_token_account,
            &f.mspy_mint,
            &f.invest_token_account,
            &f.mint_authority_pda,
            SALARY_400_USDC,
        );

        let blockhash = f.svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&f.owner.pubkey()),
            &[&f.owner],
            blockhash,
        );
        let meta = f
            .svm
            .send_transaction(tx)
            .expect("execute_split should succeed");

        assert_eq!(read_token_amount(&f.svm, &f.user_usdc_account), 0);
        assert_eq!(read_token_amount(&f.svm, &f.cash_out_token_account), 280_000_000);
        assert_eq!(read_token_amount(&f.svm, &f.settlement_usdc_account), 120_000_000);
        assert_eq!(read_token_amount(&f.svm, &f.savings_token_account), 80_000_000);
        assert_eq!(read_token_amount(&f.svm, &f.invest_token_account), 40_000_000);

        let event = meta
            .logs
            .iter()
            .filter_map(|log| log.strip_prefix("Program data: "))
            .filter_map(|b64| BASE64.decode(b64).ok())
            .find_map(|bytes| {
                if bytes.starts_with(SplitExecuted::DISCRIMINATOR) {
                    SplitExecuted::try_from_slice(&bytes[8..]).ok()
                } else {
                    None
                }
            })
            .expect("SplitExecuted event should be emitted in program logs");

        assert_eq!(event.owner, f.owner.pubkey());
        assert_eq!(event.total_amount, SALARY_400_USDC);
        assert_eq!(event.cash_out_amount, 280_000_000);
        assert_eq!(event.savings_amount, 80_000_000);
        assert_eq!(event.invest_amount, 40_000_000);
        assert_eq!(event.cash_out_destination, f.cash_out_token_account);
        assert_eq!(event.savings_destination, f.savings_token_account);
        assert_eq!(event.invest_destination, f.invest_token_account);
        assert!(event.timestamp >= 0, "SplitExecuted timestamp must be populated");
    }

    #[test]
    fn test_execute_split_rejects_unauthorized_caller() {
        let mut f = setup_split_fixture(SALARY_400_USDC);
        let attacker = Keypair::new();
        f.svm.airdrop(&attacker.pubkey(), 10 * LAMPORTS_PER_SOL).unwrap();

        let ix = create_execute_split_ix(
            &attacker.pubkey(),
            &f.split_config_pda,
            &f.user_usdc_account,
            &f.cash_out_token_account,
            &f.settlement_usdc_account,
            &f.mtbill_mint,
            &f.savings_token_account,
            &f.mspy_mint,
            &f.invest_token_account,
            &f.mint_authority_pda,
            SALARY_400_USDC,
        );

        let blockhash = f.svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&attacker.pubkey()),
            &[&attacker],
            blockhash,
        );
        assert_custom_error(f.svm.send_transaction(tx), ERROR_ANCHOR_CONSTRAINT_SEEDS);
    }

    #[test]
    fn test_execute_split_rejects_mismatched_destination() {
        let mut f = setup_split_fixture(SALARY_400_USDC);
        let wrong_dest = Pubkey::new_unique();
        set_spl_token_account(&mut f.svm, &wrong_dest, &f.usdc_mint, &Pubkey::new_unique(), 0);

        let ix = create_execute_split_ix(
            &f.owner.pubkey(),
            &f.split_config_pda,
            &f.user_usdc_account,
            &wrong_dest,
            &f.settlement_usdc_account,
            &f.mtbill_mint,
            &f.savings_token_account,
            &f.mspy_mint,
            &f.invest_token_account,
            &f.mint_authority_pda,
            SALARY_400_USDC,
        );

        let blockhash = f.svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&f.owner.pubkey()),
            &[&f.owner],
            blockhash,
        );
        assert_custom_error(f.svm.send_transaction(tx), ERROR_INVALID_DESTINATION);
    }

    #[test]
    fn test_execute_split_rejects_zero_amount() {
        let mut f = setup_split_fixture(SALARY_400_USDC);

        let ix = create_execute_split_ix(
            &f.owner.pubkey(),
            &f.split_config_pda,
            &f.user_usdc_account,
            &f.cash_out_token_account,
            &f.settlement_usdc_account,
            &f.mtbill_mint,
            &f.savings_token_account,
            &f.mspy_mint,
            &f.invest_token_account,
            &f.mint_authority_pda,
            0,
        );

        let blockhash = f.svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&f.owner.pubkey()),
            &[&f.owner],
            blockhash,
        );
        assert_custom_error(f.svm.send_transaction(tx), ERROR_INVALID_AMOUNT);
    }

    #[test]
    fn test_execute_split_succeeds_when_cash_out_and_settlement_share_account() {
        let mut f = setup_split_fixture(SALARY_400_USDC);

        let ix = create_execute_split_ix(
            &f.owner.pubkey(),
            &f.split_config_pda,
            &f.user_usdc_account,
            &f.cash_out_token_account,
            &f.cash_out_token_account, // same mutable account as cash_out_token_account
            &f.mtbill_mint,
            &f.savings_token_account,
            &f.mspy_mint,
            &f.invest_token_account,
            &f.mint_authority_pda,
            SALARY_400_USDC,
        );

        let blockhash = f.svm.latest_blockhash();
        let tx = Transaction::new_signed_with_payer(
            &[ix],
            Some(&f.owner.pubkey()),
            &[&f.owner],
            blockhash,
        );
        f.svm
            .send_transaction(tx)
            .expect("execute_split should not fail with ConstraintDuplicateMutableAccount (2040)");

        assert_eq!(read_token_amount(&f.svm, &f.user_usdc_account), 0);
        assert_eq!(read_token_amount(&f.svm, &f.cash_out_token_account), SALARY_400_USDC);
        assert_eq!(read_token_amount(&f.svm, &f.savings_token_account), 80_000_000);
        assert_eq!(read_token_amount(&f.svm, &f.invest_token_account), 40_000_000);
    }
}
