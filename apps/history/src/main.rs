use fjell_history::inspect;
use std::{env, process::ExitCode};

fn main() -> ExitCode {
    let args: Vec<_> = env::args().skip(1).collect();
    if args.is_empty() {
        for (step, requested) in [(0, 2), (1, 2), (1, 3), (2, 3), (3, 3), (4, 4)] {
            println!(
                "step {step} {}",
                inspect(step, requested, 1).expect("fixed input")
            );
        }
        return ExitCode::SUCCESS;
    }
    if let [step, rev, size] = args.as_slice()
        && let (Ok(s), Ok(r), Ok(n)) = (step.parse(), rev.parse(), size.parse())
        && let Ok(value) = inspect(s, r, n)
    {
        println!("{value}");
        return ExitCode::SUCCESS;
    }
    eprintln!("Usage: fjell-history [step(0-4) linux_revision(2-4) page_size(1-2)]");
    ExitCode::from(2)
}
