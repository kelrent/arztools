import simpleGit, {
    SimpleGit,
    SimpleGitOptions,
    LogResult,
    MergeResult,
    PullResult,
    PushResult
} from 'simple-git';

interface GitCommit {
    hash: string;
    hashShort: string;
    author: string;
    date: string;
    message: string;
}

interface GitStatus {
    branch: string;
    changes: string[];
    clean: boolean;
}

interface GitActionResult {
    success: boolean;
    message: string;
    updated?: boolean;
}

class GitService {
    private git: SimpleGit;
    private locked = false;

    constructor() {
        const options: Partial<SimpleGitOptions> = {
            baseDir: process.cwd(),
            binary: 'git',
            maxConcurrentProcesses: 1,
        };
        this.git = simpleGit(options);
    }

    private async lock<T>(fn: () => Promise<T>): Promise<T> {
        while (this.locked) await new Promise(r => setTimeout(r, 100));
        this.locked = true;
        try {
            return await fn();
        } finally {
            this.locked = false;
        }
    }

    async getLastCommit(): Promise<GitCommit | null> {
        return this.lock(async () => {
            try {
                const log: LogResult = await this.git.log({ n: 1 });
                if (!log.latest) {
                    return null;
                }

                return {
                    hash: log.latest.hash,
                    hashShort: log.latest.hash.substring(0, 7),
                    author: log.latest.author_name,
                    date: log.latest.date,
                    message: log.latest.message,
                };
            } catch {
                return null;
            }
        });
    }

    async pullFrom(branch = 'dev'): Promise<GitActionResult> {
        return this.lock(async () => {
            try {
                await this.git.fetch();
                const result: PullResult = await this.git.pull('origin', branch);
                const changed = result.summary.changes || result.summary.insertions || result.summary.deletions;
                if (changed) {
                    return { success: true, updated: true, message: `Обновлено: ${JSON.stringify(result.summary)}` };
                }

                return { success: true, updated: false, message: 'Нет изменений' };
            } catch (e: any) {
                return { success: false, message: e?.message || `Ошибка при вытягивании изменений из '${branch}'` };
            }
        });
    }

    async pushTo(branch = 'dev'): Promise<GitActionResult> {
        return this.lock(async () => {
            try {
                const result: PushResult = await this.git.push('origin', branch);
                const pushedRefs =
                    result.pushed?.map(p => `${p.local} → ${p.remote}`).join(', ') || null;

                const remoteMsg = pushedRefs
                    ? `Отправлено: ${pushedRefs}`
                    : 'Изменений для отправки нет';

                return { success: true, message: remoteMsg };
            } catch (e: any) {
                return { success: false, message: e?.message || `Ошибка при отправке в '${branch}'` };
            }
        });
    }

    async mergeFrom(branch = 'origin/dev'): Promise<GitActionResult> {
        return this.lock(async () => {
            try {
                const result: MergeResult = await this.git.merge([branch]);
                if (result.failed) {
                    return { success: false, message: result.conflicts.map(c => c.reason).join('\n') || `Ошибка при слиянии ${branch}` };
                }

                return {
                    success: true,
                    message: result.summary ? JSON.stringify(result.summary) : `Слияние с '${branch}' успешно`,
                };
            } catch (e: any) {
                return { success: false, message: e?.message || `Ошибка при слиянии с '${branch}'` };
            }
        });
    }

    async getBranch(): Promise<string | null> {
        return this.lock(async () => {
            try {
                const branch = await this.git.revparse(['--abbrev-ref', 'HEAD']);
                return branch.trim();
            } catch {
                return null;
            }
        });
    }

    async getStatus(): Promise<GitStatus> {
        return this.lock(async () => {
            try {
                const status = await this.git.status();
                return { branch: status.current || '', changes: status.files.map(f => f.path), clean: status.isClean() };
            } catch {
                return { branch: '', changes: [], clean: false };
            }
        });
    }
}

export default new GitService();
